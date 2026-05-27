import { Elysia, t } from 'elysia';

import { verifyMercadoPagoWebhookSignature } from '@car/integrations';

import { env } from '../../config/env';
import { demoPaymentMethods } from '../../fixtures/demo-data';
import { captureApiEvent } from '../../lib/analytics';
import { auth } from '../auth/better-auth';
import {
  calculateDriverBalanceAmount,
  getDriverDashboardSnapshot,
} from '../driver/trip-summary.service';
import { handleDlocalWebhook } from './dlocal.webhook.handler';
import {
  createDriverPayout,
  createTripReservationPayment,
  getPaymentDetail,
  listPaymentHistory,
  releaseDriverPayout,
} from './payment.service';
import { createPaymentSchema, createPayoutSchema, PaymentServiceError } from './payment.types';

async function resolveSessionUserId(request: Request): Promise<string | null> {
  const session = await auth.api.getSession({ headers: request.headers });
  return session?.user.id ?? null;
}

function toHttpError(
  status: (code: number, response: unknown) => unknown,
  error: unknown,
): unknown {
  if (error instanceof PaymentServiceError) {
    return status(error.statusCode, {
      message: error.message,
      code: error.code,
    });
  }

  throw error;
}

export const paymentsRoutes = new Elysia({ prefix: '/payments' })
  .get('/wallet', async ({ request, status }) => {
    const actorUserId = await resolveSessionUserId(request);

    if (!actorUserId) {
      return status(401, { message: 'Unauthorized' });
    }

    const completedTrips = (await getDriverDashboardSnapshot(actorUserId)).completed;
    const balance = calculateDriverBalanceAmount(completedTrips);

    return {
      wallet: {
        balance,
        currency: 'ARS',
        transactions: completedTrips.map((trip) => ({
          id: `driver-trip-${trip.id}`,
          description: `Viaje ${trip.origin} - ${trip.destination}`,
          amount: trip.revenueArs,
          currency: 'ARS',
          date: trip.date,
          type: 'credit' as const,
        })),
      },
    };
  })
  .get('/methods', async ({ request, status }) => {
    const actorUserId = await resolveSessionUserId(request);

    if (!actorUserId) {
      return status(401, { message: 'Unauthorized' });
    }

    return { items: demoPaymentMethods, total: demoPaymentMethods.length };
  })
  .post('/create', async ({ body, request, status }) => {
    const actorUserId = await resolveSessionUserId(request);

    if (!actorUserId) {
      return status(401, { message: 'Unauthorized' });
    }

    try {
      return await createTripReservationPayment(actorUserId, createPaymentSchema.parse(body));
    } catch (error) {
      return toHttpError(status, error);
    }
  })
  .get('/history', async ({ query, request, status }) => {
    const actorUserId = await resolveSessionUserId(request);

    if (!actorUserId) {
      return status(401, { message: 'Unauthorized' });
    }

    const limit = Math.min(Math.max(Number(query.limit ?? 25), 1), 100);
    return { items: await listPaymentHistory(actorUserId, limit) };
  })
  .get('/:id', async ({ params, request, status }) => {
    const actorUserId = await resolveSessionUserId(request);

    if (!actorUserId) {
      return status(401, { message: 'Unauthorized' });
    }

    try {
      return await getPaymentDetail(actorUserId, params.id);
    } catch (error) {
      return toHttpError(status, error);
    }
  })
  .get('/:id/status', async ({ params, request, status }) => {
    const actorUserId = await resolveSessionUserId(request);

    if (!actorUserId) {
      return status(401, { message: 'Unauthorized' });
    }

    try {
      const payment = await getPaymentDetail(actorUserId, params.id);
      return {
        id: payment.id,
        status: payment.status,
        escrowStatus: payment.escrowStatus,
        providerStatus: payment.providerStatus,
        providerStatusCode: payment.providerStatusCode,
      };
    } catch (error) {
      return toHttpError(status, error);
    }
  })
  .post('/internal/payouts', async ({ body, request, status }) => {
    const actorUserId = await resolveSessionUserId(request);

    if (!actorUserId) {
      return status(401, { message: 'Unauthorized' });
    }

    try {
      return await createDriverPayout(actorUserId, createPayoutSchema.parse(body));
    } catch (error) {
      return toHttpError(status, error);
    }
  })
  .post('/internal/payouts/:id/release', async ({ params, request, status }) => {
    const actorUserId = await resolveSessionUserId(request);

    if (!actorUserId) {
      return status(401, { message: 'Unauthorized' });
    }

    try {
      return await releaseDriverPayout(actorUserId, params.id);
    } catch (error) {
      return toHttpError(status, error);
    }
  })
  .post(
    '/checkout',
    async ({ status }) => {
      return status(410, {
        message:
          'Mercado Pago checkout is deprecated. Use POST /payments/create for dLocal payments.',
      });
    },
    {
      body: t.Object({
        title: t.String({ minLength: 2 }),
        unitPriceArsCents: t.Number({ minimum: 1 }),
        quantity: t.Number({ minimum: 1 }),
        payerEmail: t.String({ format: 'email' }),
      }),
    },
  )
  .post('/webhooks/mercadopago', ({ body, headers, status }) => {
    const signatureHeader = headers['x-signature'];
    const requestId = headers['x-request-id'];

    const valid = verifyMercadoPagoWebhookSignature({
      webhookSecret: env.MERCADO_PAGO_WEBHOOK_SECRET ?? '',
      signatureHeader: typeof signatureHeader === 'string' ? signatureHeader : '',
      requestId: typeof requestId === 'string' ? requestId : '',
      payload: body,
    });

    if (!valid && env.MERCADO_PAGO_WEBHOOK_SECRET) {
      captureApiEvent({
        distinctId: 'payments-webhook-mercadopago',
        event: 'payment webhook rejected',
        properties: {
          provider: 'mercado_pago',
          signatureVerified: false,
        },
      });

      return status(401, { ok: false, message: 'Invalid webhook signature' });
    }

    captureApiEvent({
      distinctId: 'payments-webhook-mercadopago',
      event: 'payment webhook received',
      properties: {
        provider: 'mercado_pago',
        signatureVerified: valid,
      },
    });

    return {
      ok: true,
      provider: 'mercado_pago',
      legacy: true,
    };
  });

export const dlocalWebhooksRoutes = new Elysia().post(
  '/webhooks/dlocal',
  async ({ request, headers, status }) => {
    const rawBody = await request.text();
    const result = await handleDlocalWebhook({
      rawBody,
      authorizationHeader: typeof headers.authorization === 'string' ? headers.authorization : '',
      xDate: typeof headers['x-date'] === 'string' ? headers['x-date'] : '',
    });

    if (!result.ok) {
      return status(result.rejected ? 401 : 400, {
        ok: false,
        message: result.message ?? 'Webhook rejected',
      });
    }

    return { ok: true, provider: 'dlocal', duplicate: Boolean(result.duplicate) };
  },
);
