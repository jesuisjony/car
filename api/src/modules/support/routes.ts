import { Elysia, t } from 'elysia';

import { captureApiEvent, getApiAnalyticsContext } from '../../lib/analytics';
import { getSessionUserFromRequest } from '../auth/session';
import { getSupportService } from './service';

export const supportRoutes = new Elysia({ prefix: '/support' })
  .post('/chatwoot/bootstrap', async ({ request, status }) => {
    const user = await getSessionUserFromRequest(request);
    if (!user) {
      return status(401, { message: 'Unauthorized', code: 'SUPPORT_UNAUTHORIZED' });
    }

    const bootstrap = await getSupportService().bootstrapClientSession(user.id);

    captureApiEvent({
      distinctId: user.id,
      event: 'support chatwoot bootstrap generated',
      properties: {
        provider: 'chatwoot',
      },
    });

    return bootstrap;
  })
  .post(
    '/chatwoot/conversations',
    async ({ body, request, status }) => {
      const user = await getSessionUserFromRequest(request);
      if (!user) {
        return status(401, { message: 'Unauthorized', code: 'SUPPORT_UNAUTHORIZED' });
      }

      const opened = await getSupportService().openSupportConversation(user.id, body);

      captureApiEvent({
        distinctId: user.id,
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
  async ({ request, headers }) => {
    const analyticsContext = getApiAnalyticsContext(request, 'support-webhook-chatwoot');
    const rawBody = await request.text();
    const signatureHeader =
      (typeof headers['x-chatwoot-signature'] === 'string'
        ? headers['x-chatwoot-signature']
        : '') ||
      (typeof headers['x-hub-signature-256'] === 'string' ? headers['x-hub-signature-256'] : '');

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
  },
);
