import {
  dlocalPayinPaymentSchema,
  dlocalPayoutSchema,
  verifyDlocalPayinsSignature,
} from '@car/integrations-ar';

import { env } from '../../config/env';
import { captureApiEvent } from '../../lib/analytics';
import {
  getPaymentByProviderReference,
  getPayoutByProviderReference,
  insertPaymentEvent,
  updatePayoutFromProvider,
} from './dlocal.repository';
import { getDlocalPayout } from './dlocal.service';
import { applyDlocalPaymentNotification } from './payment.service';
import { mapDlocalPayoutStatus, redactPaymentPayload } from './payment.utils';

export type WebhookResult = {
  ok: boolean;
  duplicate?: boolean;
  rejected?: boolean;
  message?: string;
};

function parseRawJson(rawBody: string): unknown {
  return JSON.parse(rawBody) as unknown;
}

function isPayoutNotification(payload: unknown): boolean {
  const candidate = payload as { id?: unknown; external_id?: unknown };
  return (
    typeof candidate.id === 'string' &&
    candidate.id.startsWith('PO-') &&
    typeof candidate.external_id === 'string'
  );
}

export async function handleDlocalWebhook(input: {
  rawBody: string;
  authorizationHeader: string;
  xDate: string;
}): Promise<WebhookResult> {
  const payload = parseRawJson(input.rawBody);

  if (isPayoutNotification(payload)) {
    const parsedPayout = dlocalPayoutSchema.parse(payload);
    const payout = await getPayoutByProviderReference({
      providerPayoutId: parsedPayout.id,
      externalId: parsedPayout.external_id,
    });

    const confirmedPayout = env.DLOCAL_PAYOUTS_CLIENT_ID
      ? await getDlocalPayout(parsedPayout.id)
      : parsedPayout;
    const event = await insertPaymentEvent({
      payoutId: payout?.id,
      eventType: 'payout_updated',
      source: 'webhook',
      eventDedupeKey: `payout:update:${confirmedPayout.id}:${confirmedPayout.status}:${confirmedPayout.status_code ?? 'none'}`,
      providerEventId: confirmedPayout.id,
      signatureVerified: Boolean(env.DLOCAL_PAYOUTS_CLIENT_ID),
      rawPayload: redactPaymentPayload(payload),
      normalizedPayload: {
        status: confirmedPayout.status,
        statusCode: confirmedPayout.status_code,
      },
    });

    if (!event) {
      return { ok: true, duplicate: true };
    }

    if (payout) {
      await updatePayoutFromProvider({
        payoutId: payout.id,
        providerPayoutId: confirmedPayout.id,
        providerStatus: confirmedPayout.status,
        providerStatusCode: confirmedPayout.status_code,
        providerStatusDetail: confirmedPayout.status_detail,
        status: mapDlocalPayoutStatus(confirmedPayout.status),
        onHold: confirmedPayout.on_hold ?? false,
        metadata: redactPaymentPayload(confirmedPayout) as Record<string, unknown>,
      });
    }

    return { ok: true };
  }

  const signatureVerified = verifyDlocalPayinsSignature({
    xLogin: env.DLOCAL_PAYINS_X_LOGIN ?? '',
    xDate: input.xDate,
    secretKey: env.DLOCAL_PAYINS_SECRET_KEY ?? '',
    rawBody: input.rawBody,
    authorizationHeader: input.authorizationHeader,
    maxSkewSeconds: env.DLOCAL_WEBHOOK_MAX_SKEW_SECONDS,
  });

  if (!signatureVerified) {
    captureApiEvent({
      distinctId: 'payments-webhook-dlocal',
      event: 'payment webhook rejected',
      properties: { provider: 'dlocal', signatureVerified: false },
    });

    await insertPaymentEvent({
      eventType: 'webhook_rejected',
      source: 'webhook',
      eventDedupeKey: `webhook:rejected:${Date.now()}`,
      signatureVerified: false,
      rawPayload: {},
      normalizedPayload: { reason: 'invalid_signature' },
    });

    return { ok: false, rejected: true, message: 'Invalid webhook signature' };
  }

  const parsedPayment = dlocalPayinPaymentSchema.parse(payload);
  const payment = await getPaymentByProviderReference({
    providerPaymentId: parsedPayment.id,
    providerOrderId: parsedPayment.order_id,
  });

  await applyDlocalPaymentNotification(payment, parsedPayment, signatureVerified);

  return { ok: true };
}
