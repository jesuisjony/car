import { Elysia, t } from 'elysia';

import { verifyMercadoPagoWebhookSignature } from '@car/integrations';

import { env } from '../../config/env';
import { demoPaymentMethods } from '../../fixtures/demo-data';
import { captureApiEvent } from '../../lib/analytics';
import { getSessionUserFromRequest } from '../auth/session';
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
import { createPaymentSchema, createPayoutSchema } from './payment.types';

export const paymentsRoutes = new Elysia({ prefix: '/payments' })
  .get('/wallet', async ({ request, status }) => {
    const user = await getSessionUserFromRequest(request);
    if (!user) {
      return status(401, { message: 'Unauthorized', code: 'UNAUTHORIZED' });
    }

    const completedTrips = (await getDriverDashboardSnapshot(user.id)).completed;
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
    const user = await getSessionUserFromRequest(request);
    if (!user) {
      return status(401, { message: 'Unauthorized', code: 'UNAUTHORIZED' });
    }

    return { items: demoPaymentMethods, total: demoPaymentMethods.length };
  })
  .post('/create', async ({ body, request, status }) => {
    const user = await getSessionUserFromRequest(request);
    if (!user) {
      return status(401, { message: 'Unauthorized', code: 'UNAUTHORIZED' });
    }

    return createTripReservationPayment(user.id, createPaymentSchema.parse(body));
  })
  .get('/history', async ({ query, request, status }) => {
    const user = await getSessionUserFromRequest(request);
    if (!user) {
      return status(401, { message: 'Unauthorized', code: 'UNAUTHORIZED' });
    }

    const limit = Math.min(Math.max(Number(query.limit ?? 25), 1), 100);
    return { items: await listPaymentHistory(user.id, limit) };
  })
  .get('/:id', async ({ params, request, status }) => {
    const user = await getSessionUserFromRequest(request);
    if (!user) {
      return status(401, { message: 'Unauthorized', code: 'UNAUTHORIZED' });
    }

    return getPaymentDetail(user.id, params.id);
  })
  .get('/:id/status', async ({ params, request, status }) => {
    const user = await getSessionUserFromRequest(request);
    if (!user) {
      return status(401, { message: 'Unauthorized', code: 'UNAUTHORIZED' });
    }

    const payment = await getPaymentDetail(user.id, params.id);
    return {
      id: payment.id,
      status: payment.status,
      escrowStatus: payment.escrowStatus,
      providerStatus: payment.providerStatus,
      providerStatusCode: payment.providerStatusCode,
    };
  })
  .post('/internal/payouts', async ({ body, request, status }) => {
    const user = await getSessionUserFromRequest(request);
    if (!user) {
      return status(401, { message: 'Unauthorized', code: 'UNAUTHORIZED' });
    }

    return createDriverPayout(user.id, createPayoutSchema.parse(body));
  })
  .post('/internal/payouts/:id/release', async ({ params, request, status }) => {
    const user = await getSessionUserFromRequest(request);
    if (!user) {
      return status(401, { message: 'Unauthorized', code: 'UNAUTHORIZED' });
    }

    return releaseDriverPayout(user.id, params.id);
  })
  .post(
    '/checkout',
    async ({ status }) => {
      return status(410, {
        message:
          'Mercado Pago checkout is deprecated. Use POST /payments/create for dLocal payments.',
        code: 'PAYMENTS_CHECKOUT_DEPRECATED',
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
