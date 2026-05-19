import { randomUUID } from 'node:crypto';

import type { DlocalPayinPayment, DlocalPayout } from '@car/integrations-ar';

import { env } from '../../config/env';
import { captureApiEvent, captureApiException } from '../../lib/analytics';
import {
  createLocalPayment,
  createLocalPayout,
  getPaymentBookingContext,
  getPaymentById,
  getPaymentByIdempotencyKey,
  getPaymentForAccess,
  getPayoutById,
  insertPaymentEvent,
  isAdminUser,
  listUserPayments,
  markPaymentEscrowReleased,
  updatePaymentFromProvider,
  updatePayoutFromProvider,
} from './dlocal.repository';
import { createDlocalPayin, releaseDlocalPayout, submitDlocalPayout } from './dlocal.service';
import type { CreatePaymentInput, CreatePayoutInput, PublicPayment } from './payment.types';
import { PaymentServiceError } from './payment.types';
import {
  buildDlocalIdempotencyKey,
  buildPaymentAmounts,
  centsToDlocalAmount,
  mapDlocalPaymentStatus,
  mapDlocalPayoutStatus,
  redactPaymentPayload,
  toPublicPayment,
} from './payment.utils';

function normalizePayoutMethod(method: CreatePayoutInput['paymentMethodId']) {
  return method.toLowerCase() as 'bank_transfer' | 'instant_payment' | 'card' | 'cash_pick_up';
}

function assertConfiguredPayins(): void {
  if (
    !env.DLOCAL_PAYINS_X_LOGIN ||
    !env.DLOCAL_PAYINS_X_TRANS_KEY ||
    !env.DLOCAL_PAYINS_SECRET_KEY
  ) {
    throw new PaymentServiceError(
      503,
      'DLOCAL_NOT_CONFIGURED',
      'dLocal PayIns credentials are not configured',
    );
  }
}

export async function createTripReservationPayment(
  actorUserId: string,
  input: CreatePaymentInput,
): Promise<PublicPayment> {
  assertConfiguredPayins();

  const bookingContext = await getPaymentBookingContext(input.bookingId);

  if (!bookingContext) {
    throw new PaymentServiceError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
  }

  if (bookingContext.passengerUserId !== actorUserId) {
    throw new PaymentServiceError(
      403,
      'FORBIDDEN',
      'Only the booking passenger can pay for this reservation',
    );
  }

  if (bookingContext.bookingStatus !== 'pending') {
    throw new PaymentServiceError(409, 'BOOKING_NOT_PAYABLE', 'Only pending bookings can be paid');
  }

  const idempotencyKey =
    input.clientIdempotencyKey ?? buildDlocalIdempotencyKey('pay', input.bookingId);
  const existingPayment = await getPaymentByIdempotencyKey(idempotencyKey);

  if (existingPayment) {
    return toPublicPayment(existingPayment);
  }

  const amounts = buildPaymentAmounts(
    bookingContext.totalPriceArsCents,
    env.DLOCAL_PLATFORM_FEE_BPS,
  );
  const providerOrderId = `booking_${input.bookingId.replace(/-/g, '')}`.slice(0, 125);
  const localPayment = await createLocalPayment({
    bookingContext,
    providerOrderId,
    ...amounts,
    currency: env.DLOCAL_DEFAULT_CURRENCY,
    idempotencyKey,
    notificationUrl: env.DLOCAL_PAYINS_NOTIFICATION_URL,
  });

  const dlocalPayment = await createDlocalPayin(
    {
      amount: centsToDlocalAmount(amounts.grossAmountCents),
      currency: env.DLOCAL_DEFAULT_CURRENCY,
      country: env.DLOCAL_DEFAULT_COUNTRY,
      payment_method_id: input.paymentMethodId,
      payment_method_flow: input.paymentMethodFlow,
      payer: {
        name: bookingContext.passengerName,
        email: bookingContext.passengerEmail,
        document: input.payerDocument || bookingContext.passengerDni || actorUserId,
        phone: input.payerPhone ?? bookingContext.passengerPhone ?? undefined,
        user_reference: actorUserId,
        ip: input.payerIp,
        device_id: input.deviceId,
      },
      card:
        input.cardToken || input.cardId || input.cvvToken
          ? {
              token: input.cardToken,
              card_id: input.cardId,
              cvv_token: input.cvvToken,
              capture: true,
              save: false,
            }
          : undefined,
      order_id: providerOrderId,
      description: `Trip reservation ${bookingContext.originCity} to ${bookingContext.destinationCity}`,
      notification_url: env.DLOCAL_PAYINS_NOTIFICATION_URL,
      callback_url:
        input.paymentMethodFlow === 'REDIRECT' ? env.DLOCAL_PAYINS_CALLBACK_URL : undefined,
      additional_risk_data: {
        basket: [
          {
            unit_price: centsToDlocalAmount(amounts.grossAmountCents),
            quantity: 1,
            category: 'carpool_reservation',
            item_reference: bookingContext.bookingId,
            product_name: 'Trip reservation',
          },
        ],
      },
    },
    idempotencyKey,
  );

  await insertPaymentEvent({
    paymentId: localPayment.id,
    eventType: 'payin_created',
    source: 'api',
    eventDedupeKey: `payin:create:${dlocalPayment.id}`,
    providerEventId: dlocalPayment.id,
    signatureVerified: true,
    rawPayload: redactPaymentPayload(dlocalPayment),
    normalizedPayload: { status: dlocalPayment.status, statusCode: dlocalPayment.status_code },
  });

  const mappedStatus = mapDlocalPaymentStatus(dlocalPayment.status);
  const updatedPayment = await updatePaymentFromProvider({
    paymentId: localPayment.id,
    providerPaymentId: dlocalPayment.id,
    providerStatus: dlocalPayment.status,
    providerStatusCode: dlocalPayment.status_code,
    providerStatusDetail: dlocalPayment.status_detail,
    status: mappedStatus.status,
    escrowStatus: mappedStatus.escrowStatus,
    checkoutUrl: dlocalPayment.redirect_url ?? null,
    metadata: redactPaymentPayload(dlocalPayment) as Record<string, unknown>,
  });
  if (!updatedPayment) {
    throw new PaymentServiceError(500, 'PAYMENT_UPDATE_FAILED', 'Could not update payment');
  }

  captureApiEvent({
    distinctId: actorUserId,
    event: 'payment created',
    properties: {
      provider: 'dlocal',
      bookingId: bookingContext.bookingId,
      status: mappedStatus.status,
      grossAmountCents: amounts.grossAmountCents,
      platformFeeCents: amounts.platformFeeCents,
    },
  });

  return toPublicPayment(updatedPayment);
}

export async function getPaymentDetail(
  actorUserId: string,
  paymentId: string,
): Promise<PublicPayment> {
  const payment = await getPaymentForAccess(paymentId, actorUserId);

  if (payment) {
    return toPublicPayment(payment);
  }

  if (await isAdminUser(actorUserId)) {
    const adminPayment = await getPaymentById(paymentId);

    if (adminPayment) {
      return toPublicPayment(adminPayment);
    }
  }

  throw new PaymentServiceError(404, 'PAYMENT_NOT_FOUND', 'Payment not found');
}

export async function listPaymentHistory(
  actorUserId: string,
  limit: number,
): Promise<PublicPayment[]> {
  return (await listUserPayments(actorUserId, limit)).map(toPublicPayment);
}

export async function createDriverPayout(
  actorUserId: string,
  input: CreatePayoutInput,
): Promise<{ id: string; status: string }> {
  if (!(await isAdminUser(actorUserId))) {
    throw new PaymentServiceError(403, 'ADMIN_REQUIRED', 'Admin role is required');
  }

  const payment = await getPaymentById(input.paymentId);

  if (!payment) {
    throw new PaymentServiceError(404, 'PAYMENT_NOT_FOUND', 'Payment not found');
  }

  if (payment.status !== 'paid' && payment.status !== 'authorized') {
    throw new PaymentServiceError(
      409,
      'PAYMENT_NOT_RELEASABLE',
      'Payment must be paid or authorized before payout',
    );
  }

  if (payment.escrowStatus !== 'held') {
    throw new PaymentServiceError(409, 'ESCROW_NOT_HELD', 'Payment escrow is not held');
  }

  const externalId = `payout_${payment.id.replace(/-/g, '')}`.slice(0, 125);
  const localPayout = await createLocalPayout({
    paymentId: payment.id,
    bookingId: payment.bookingId,
    driverUserId: payment.driverUserId,
    externalId,
    amountCents: payment.driverAmountCents,
    currency: input.currency,
    country: input.country,
    method: normalizePayoutMethod(input.paymentMethodId),
    flowType: input.flowType,
    idempotencyKey: buildDlocalIdempotencyKey('po', payment.id),
    metadata: { beneficiary: redactPaymentPayload(input.beneficiary) },
  });

  const dlocalPayout = await submitDlocalPayout({
    external_id: externalId,
    payment_method_id: input.paymentMethodId,
    flow_type: input.flowType,
    country: input.country,
    currency: input.currency,
    currency_to_pay: input.currency,
    amount: centsToDlocalAmount(payment.driverAmountCents),
    purpose: input.purpose,
    statement_descriptor: 'Carpool driver payout',
    description: 'Driver payout for completed carpool reservation',
    on_hold: true,
    notification_url: env.DLOCAL_PAYOUTS_NOTIFICATION_URL,
    beneficiary: input.beneficiary,
    remitter: input.remitter,
  });

  await insertPaymentEvent({
    paymentId: payment.id,
    payoutId: localPayout.id,
    eventType: 'payout_created',
    source: 'internal',
    eventDedupeKey: `payout:create:${dlocalPayout.id}`,
    providerEventId: dlocalPayout.id,
    signatureVerified: true,
    rawPayload: redactPaymentPayload(dlocalPayout),
    normalizedPayload: { status: dlocalPayout.status, statusCode: dlocalPayout.status_code },
  });

  const updatedPayout = await updatePayoutFromProvider({
    payoutId: localPayout.id,
    providerPayoutId: dlocalPayout.id,
    providerStatus: dlocalPayout.status,
    providerStatusCode: dlocalPayout.status_code,
    providerStatusDetail: dlocalPayout.status_detail,
    status: mapDlocalPayoutStatus(dlocalPayout.status),
    onHold: dlocalPayout.on_hold ?? true,
    metadata: redactPaymentPayload(dlocalPayout) as Record<string, unknown>,
  });
  if (!updatedPayout) {
    throw new PaymentServiceError(500, 'PAYOUT_UPDATE_FAILED', 'Could not update payout');
  }

  return { id: updatedPayout.id, status: updatedPayout.status };
}

export async function releaseDriverPayout(
  actorUserId: string,
  payoutId: string,
): Promise<{ id: string; status: string }> {
  if (!(await isAdminUser(actorUserId))) {
    throw new PaymentServiceError(403, 'ADMIN_REQUIRED', 'Admin role is required');
  }

  const payout = await getPayoutById(payoutId);

  if (!payout) {
    throw new PaymentServiceError(404, 'PAYOUT_NOT_FOUND', 'Payout not found');
  }

  if (!payout.providerPayoutId) {
    throw new PaymentServiceError(
      409,
      'PAYOUT_NOT_SUBMITTED',
      'Payout has not been submitted to dLocal',
    );
  }

  if (payout.status !== 'on_hold') {
    throw new PaymentServiceError(
      409,
      'PAYOUT_NOT_ON_HOLD',
      'Only merchant-held payouts can be released',
    );
  }

  const payment = await getPaymentById(payout.paymentId);

  if (!payment) {
    throw new PaymentServiceError(404, 'PAYMENT_NOT_FOUND', 'Payment not found');
  }

  const bookingContext = await getPaymentBookingContext(payment.bookingId);

  if (
    !bookingContext ||
    bookingContext.bookingStatus !== 'completed' ||
    !bookingContext.bookingCompletedAt
  ) {
    throw new PaymentServiceError(
      409,
      'BOOKING_NOT_COMPLETED',
      'Booking must be completed before payout release',
    );
  }

  if (payment.escrowStatus !== 'held' || payment.driverAmountCents !== payout.amountCents) {
    throw new PaymentServiceError(
      409,
      'ESCROW_RECONCILIATION_FAILED',
      'Payment escrow cannot be reconciled for release',
    );
  }

  let dlocalPayout: DlocalPayout;

  try {
    dlocalPayout = await releaseDlocalPayout(payout.providerPayoutId);
  } catch (error) {
    captureApiException(error, actorUserId, { route: 'releaseDriverPayout', payoutId });
    throw error;
  }

  const updatedPayout = await updatePayoutFromProvider({
    payoutId: payout.id,
    providerPayoutId: dlocalPayout.id,
    providerStatus: dlocalPayout.status,
    providerStatusCode: dlocalPayout.status_code,
    providerStatusDetail: dlocalPayout.status_detail,
    status: mapDlocalPayoutStatus(dlocalPayout.status),
    onHold: dlocalPayout.on_hold ?? false,
    metadata: redactPaymentPayload(dlocalPayout) as Record<string, unknown>,
  });
  if (!updatedPayout) {
    throw new PaymentServiceError(500, 'PAYOUT_UPDATE_FAILED', 'Could not update payout');
  }

  await markPaymentEscrowReleased(payment.id);
  await insertPaymentEvent({
    paymentId: payment.id,
    payoutId: payout.id,
    eventType: 'payout_released',
    source: 'internal',
    eventDedupeKey: `payout:release:${payout.providerPayoutId}:${randomUUID()}`,
    providerEventId: payout.providerPayoutId,
    signatureVerified: true,
    rawPayload: redactPaymentPayload(dlocalPayout),
    normalizedPayload: { status: dlocalPayout.status, statusCode: dlocalPayout.status_code },
  });

  return { id: updatedPayout.id, status: updatedPayout.status };
}

export async function applyDlocalPaymentNotification(
  payment: Awaited<ReturnType<typeof getPaymentById>>,
  payload: DlocalPayinPayment,
  signatureVerified: boolean,
): Promise<void> {
  if (!payment) {
    return;
  }

  const event = await insertPaymentEvent({
    paymentId: payment.id,
    eventType: 'payin_updated',
    source: 'webhook',
    eventDedupeKey: `payin:update:${payload.id}:${payload.status}:${payload.status_code ?? 'none'}`,
    providerEventId: payload.id,
    signatureVerified,
    rawPayload: redactPaymentPayload(payload),
    normalizedPayload: { status: payload.status, statusCode: payload.status_code },
  });

  if (!event) {
    return;
  }

  const mappedStatus = mapDlocalPaymentStatus(payload.status);
  await updatePaymentFromProvider({
    paymentId: payment.id,
    providerPaymentId: payload.id,
    providerStatus: payload.status,
    providerStatusCode: payload.status_code,
    providerStatusDetail: payload.status_detail,
    status: mappedStatus.status,
    escrowStatus: mappedStatus.escrowStatus,
    checkoutUrl: payload.redirect_url ?? payment.checkoutUrl,
    metadata: redactPaymentPayload(payload) as Record<string, unknown>,
  });
}
