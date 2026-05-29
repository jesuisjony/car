import { Elysia, t } from 'elysia';

import { captureApiEvent, captureApiException, getApiAnalyticsContext } from '../../lib/analytics';
import { auth } from '../auth/better-auth';
import { getSupportService, SupportServiceError } from './service';

async function resolveSessionUserId(request: Request): Promise<string | null> {
  const session = await auth.api.getSession({ headers: request.headers });
  return session?.user.id ?? null;
}

function toHttpError(
  status: (code: number, response: unknown) => unknown,
  error: unknown,
): unknown {
  if (error instanceof SupportServiceError) {
    return status(error.statusCode, {
      message: error.message,
      code: error.code,
    });
  }

  throw error;
}

export const supportRoutes = new Elysia({ prefix: '/support' })
  .post('/chatwoot/bootstrap', async ({ request, status }) => {
    const actorUserId = await resolveSessionUserId(request);

    if (!actorUserId) {
      return status(401, { message: 'Unauthorized', code: 'SUPPORT_UNAUTHORIZED' });
    }

    try {
      const bootstrap = await getSupportService().bootstrapClientSession(actorUserId);

      captureApiEvent({
        distinctId: actorUserId,
        event: 'support chatwoot bootstrap generated',
        properties: {
          provider: 'chatwoot',
        },
      });

      return bootstrap;
    } catch (error) {
      captureApiException(error, actorUserId, {
        route: '/support/chatwoot/bootstrap',
      });

      return toHttpError(status, error);
    }
  })
  .post(
    '/chatwoot/conversations',
    async ({ body, request, status }) => {
      const actorUserId = await resolveSessionUserId(request);

      if (!actorUserId) {
        return status(401, { message: 'Unauthorized', code: 'SUPPORT_UNAUTHORIZED' });
      }

      try {
        const opened = await getSupportService().openSupportConversation(actorUserId, body);

        captureApiEvent({
          distinctId: actorUserId,
          event: 'support chatwoot conversation opened',
          properties: {
            provider: 'chatwoot',
            source: body.source,
            hasInitialMessage: Boolean(body.initialMessage),
            hasBookingReference: Boolean(body.bookingId),
            hasTripReference: Boolean(body.tripId),
            hasPaymentReference: Boolean(body.paymentId),
            hasVerificationReference: Boolean(body.verificationSessionId),
          },
        });

        return opened;
      } catch (error) {
        captureApiException(error, actorUserId, {
          route: '/support/chatwoot/conversations',
          source: body.source,
        });

        return toHttpError(status, error);
      }
    },
    {
      body: t.Object({
        source: t.Union([t.Literal('app'), t.Literal('web')]),
        initialMessage: t.Optional(t.String({ minLength: 1, maxLength: 4000 })),
        subject: t.Optional(t.String({ minLength: 1, maxLength: 200 })),
        bookingId: t.Optional(t.String({ format: 'uuid' })),
        tripId: t.Optional(t.String({ format: 'uuid' })),
        paymentId: t.Optional(t.String({ format: 'uuid' })),
        verificationSessionId: t.Optional(t.String({ format: 'uuid' })),
        requestKey: t.Optional(t.String({ minLength: 1, maxLength: 120 })),
      }),
    },
  );

export const chatwootWebhooksRoutes = new Elysia().post(
  '/webhooks/chatwoot',
  async ({ request, headers, status }) => {
    const analyticsContext = getApiAnalyticsContext(request, 'support-webhook-chatwoot');
    const rawBody = await request.text();
    const signatureHeader =
      (typeof headers['x-chatwoot-signature'] === 'string'
        ? headers['x-chatwoot-signature']
        : '') ||
      (typeof headers['x-hub-signature-256'] === 'string' ? headers['x-hub-signature-256'] : '');

    try {
      const result = getSupportService().processChatwootWebhook({
        rawBody,
        signatureHeader,
      });

      captureApiEvent({
        ...analyticsContext,
        event: 'support chatwoot webhook received',
        properties: {
          accepted: result.accepted,
          signatureVerified: result.signatureVerified,
          event: result.event,
          conversationId: result.conversationId,
        },
      });

      return {
        ok: true,
        ...result,
      };
    } catch (error) {
      captureApiException(
        error,
        analyticsContext.distinctId,
        {
          route: '/webhooks/chatwoot',
        },
        analyticsContext.sessionId,
      );

      return toHttpError(status, error);
    }
  },
);
