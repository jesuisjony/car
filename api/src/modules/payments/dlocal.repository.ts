import { and, desc, eq, inArray, isNull, or } from 'drizzle-orm';

import {
  bookings,
  paymentEvents,
  payments,
  payouts,
  trips,
  userRoles,
  users,
} from '../../db/schema';
import { db } from '../../lib/db';
import { decryptPiiSafe } from '../../lib/pii';
import type {
  PaymentEscrowStatus,
  PaymentStatus,
  PayoutStatus,
  PublicPayment,
} from './payment.types';

export type PaymentBookingContext = {
  bookingId: string;
  bookingStatus: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  bookingCompletedAt: Date | null;
  totalPriceArsCents: number;
  passengerUserId: string;
  passengerName: string;
  passengerEmail: string;
  passengerPhone: string | null;
  passengerDni: string | null;
  driverUserId: string;
  originCity: string;
  destinationCity: string;
};

export async function getPaymentBookingContext(
  bookingId: string,
): Promise<PaymentBookingContext | null> {
  const rows = await db
    .select({
      bookingId: bookings.id,
      bookingStatus: bookings.status,
      bookingCompletedAt: bookings.completedAt,
      totalPriceArsCents: bookings.totalPriceArsCents,
      passengerUserId: bookings.passengerUserId,
      passengerName: users.fullName,
      passengerEmail: users.email,
      passengerPhone: users.phoneNumber,
      passengerPhoneEncrypted: users.phoneNumberEncrypted,
      passengerDni: users.dni,
      passengerDniEncrypted: users.dniEncrypted,
      driverUserId: trips.driverUserId,
      originCity: trips.pickupPointName,
      destinationCity: trips.dropoffPointName,
    })
    .from(bookings)
    .innerJoin(trips, eq(bookings.tripId, trips.id))
    .innerJoin(users, eq(bookings.passengerUserId, users.id))
    .where(and(eq(bookings.id, bookingId), isNull(bookings.deletedAt), isNull(trips.deletedAt)))
    .limit(1);

  const row = rows[0];

  if (!row) {
    return null;
  }

  const { passengerPhoneEncrypted, passengerDniEncrypted, ...context } = row;

  return {
    ...context,
    passengerPhone: context.passengerPhone ?? decryptPiiSafe(passengerPhoneEncrypted),
    passengerDni: context.passengerDni ?? decryptPiiSafe(passengerDniEncrypted),
  };
}

export async function isAdminUser(userId: string): Promise<boolean> {
  const rows = await db
    .select({ id: userRoles.id })
    .from(userRoles)
    .where(and(eq(userRoles.userId, userId), inArray(userRoles.role, ['superadmin', 'admin'])))
    .limit(1);

  return Boolean(rows[0]);
}

export async function getPaymentForAccess(
  paymentId: string,
  actorUserId: string,
): Promise<PublicPayment | null> {
  const rows = await db
    .select({
      id: payments.id,
      bookingId: payments.bookingId,
      provider: payments.provider,
      status: payments.status,
      escrowStatus: payments.escrowStatus,
      currency: payments.currency,
      grossAmountCents: payments.grossAmountCents,
      platformFeeCents: payments.platformFeeCents,
      driverAmountCents: payments.driverAmountCents,
      checkoutUrl: payments.checkoutUrl,
      providerStatus: payments.providerStatus,
      providerStatusCode: payments.providerStatusCode,
      createdAt: payments.createdAt,
      updatedAt: payments.updatedAt,
    })
    .from(payments)
    .where(
      and(
        eq(payments.id, paymentId),
        or(eq(payments.passengerUserId, actorUserId), eq(payments.driverUserId, actorUserId)),
      ),
    )
    .limit(1);

  return rows[0] ?? null;
}

export async function getPaymentById(paymentId: string) {
  const rows = await db.select().from(payments).where(eq(payments.id, paymentId)).limit(1);
  return rows[0] ?? null;
}

export async function getPaymentByIdempotencyKey(
  idempotencyKey: string,
): Promise<PublicPayment | null> {
  const rows = await db
    .select({
      id: payments.id,
      bookingId: payments.bookingId,
      provider: payments.provider,
      status: payments.status,
      escrowStatus: payments.escrowStatus,
      currency: payments.currency,
      grossAmountCents: payments.grossAmountCents,
      platformFeeCents: payments.platformFeeCents,
      driverAmountCents: payments.driverAmountCents,
      checkoutUrl: payments.checkoutUrl,
      providerStatus: payments.providerStatus,
      providerStatusCode: payments.providerStatusCode,
      createdAt: payments.createdAt,
      updatedAt: payments.updatedAt,
    })
    .from(payments)
    .where(eq(payments.idempotencyKey, idempotencyKey))
    .limit(1);

  return rows[0] ?? null;
}

export async function getPaymentByProviderReference(input: {
  providerPaymentId?: string;
  providerOrderId?: string;
}) {
  if (input.providerPaymentId) {
    const rows = await db
      .select()
      .from(payments)
      .where(
        and(
          eq(payments.provider, 'dlocal'),
          eq(payments.providerPaymentId, input.providerPaymentId),
        ),
      )
      .limit(1);

    if (rows[0]) {
      return rows[0];
    }
  }

  if (!input.providerOrderId) {
    return null;
  }

  const rows = await db
    .select()
    .from(payments)
    .where(
      and(eq(payments.provider, 'dlocal'), eq(payments.providerOrderId, input.providerOrderId)),
    )
    .limit(1);

  return rows[0] ?? null;
}

export async function listUserPayments(
  actorUserId: string,
  limit: number,
): Promise<PublicPayment[]> {
  return db
    .select({
      id: payments.id,
      bookingId: payments.bookingId,
      provider: payments.provider,
      status: payments.status,
      escrowStatus: payments.escrowStatus,
      currency: payments.currency,
      grossAmountCents: payments.grossAmountCents,
      platformFeeCents: payments.platformFeeCents,
      driverAmountCents: payments.driverAmountCents,
      checkoutUrl: payments.checkoutUrl,
      providerStatus: payments.providerStatus,
      providerStatusCode: payments.providerStatusCode,
      createdAt: payments.createdAt,
      updatedAt: payments.updatedAt,
    })
    .from(payments)
    .where(or(eq(payments.passengerUserId, actorUserId), eq(payments.driverUserId, actorUserId)))
    .orderBy(desc(payments.createdAt))
    .limit(limit);
}

export async function createLocalPayment(input: {
  bookingContext: PaymentBookingContext;
  providerOrderId: string;
  grossAmountCents: number;
  platformFeeCents: number;
  driverAmountCents: number;
  currency: string;
  idempotencyKey: string;
  notificationUrl: string;
}) {
  const rows = await db
    .insert(payments)
    .values({
      bookingId: input.bookingContext.bookingId,
      passengerUserId: input.bookingContext.passengerUserId,
      driverUserId: input.bookingContext.driverUserId,
      provider: 'dlocal',
      method: 'dlocal',
      providerOrderId: input.providerOrderId,
      status: 'created',
      escrowStatus: 'none',
      currency: input.currency,
      grossAmountCents: input.grossAmountCents,
      platformFeeCents: input.platformFeeCents,
      driverAmountCents: input.driverAmountCents,
      amountArsCents: input.currency === 'ARS' ? input.grossAmountCents : 0,
      idempotencyKey: input.idempotencyKey,
      notificationUrl: input.notificationUrl,
      metadata: {},
    })
    .returning();

  const created = rows[0];
  if (!created) {
    throw new Error('Could not create local payment');
  }

  return created;
}

export async function updatePaymentFromProvider(input: {
  paymentId: string;
  providerPaymentId?: string;
  providerStatus: string;
  providerStatusCode?: string;
  providerStatusDetail?: string;
  status: PaymentStatus;
  escrowStatus: PaymentEscrowStatus;
  checkoutUrl?: string | null;
  metadata?: Record<string, unknown>;
}) {
  const now = new Date();
  const rows = await db
    .update(payments)
    .set({
      providerPaymentId: input.providerPaymentId,
      providerStatus: input.providerStatus,
      providerStatusCode: input.providerStatusCode,
      providerStatusDetail: input.providerStatusDetail,
      status: input.status,
      escrowStatus: input.escrowStatus,
      checkoutUrl: input.checkoutUrl,
      metadata: input.metadata ?? {},
      authorizedAt: input.status === 'authorized' ? now : undefined,
      paidAt: input.status === 'paid' ? now : undefined,
      failedAt: input.status === 'failed' ? now : undefined,
      cancelledAt: input.status === 'cancelled' ? now : undefined,
      refundedAt:
        input.status === 'refunded' || input.status === 'partially_refunded' ? now : undefined,
      updatedAt: now,
    })
    .where(eq(payments.id, input.paymentId))
    .returning();

  const updated = rows[0];
  if (!updated) {
    return null;
  }

  if (input.status === 'paid' || input.status === 'authorized') {
    await db
      .update(bookings)
      .set({ status: 'confirmed', updatedAt: now })
      .where(
        and(
          eq(bookings.id, updated.bookingId),
          eq(bookings.status, 'pending'),
          isNull(bookings.deletedAt),
        ),
      );
  }

  return updated;
}

export async function insertPaymentEvent(input: {
  paymentId?: string;
  payoutId?: string;
  eventType:
    | 'payin_created'
    | 'payin_updated'
    | 'refund_created'
    | 'refund_updated'
    | 'payout_created'
    | 'payout_updated'
    | 'payout_released'
    | 'webhook_received'
    | 'webhook_rejected';
  source: 'api' | 'webhook' | 'internal' | 'sandbox';
  eventDedupeKey: string;
  providerEventId?: string;
  signatureVerified: boolean;
  rawPayload: unknown;
  normalizedPayload?: unknown;
}) {
  const rows = await db
    .insert(paymentEvents)
    .values({
      paymentId: input.paymentId,
      payoutId: input.payoutId,
      provider: 'dlocal',
      eventType: input.eventType,
      source: input.source,
      providerEventId: input.providerEventId,
      eventDedupeKey: input.eventDedupeKey,
      signatureVerified: input.signatureVerified,
      rawPayload: input.rawPayload ?? {},
      normalizedPayload: input.normalizedPayload ?? {},
      processedAt: new Date(),
    })
    .onConflictDoNothing({ target: [paymentEvents.provider, paymentEvents.eventDedupeKey] })
    .returning();

  return rows[0] ?? null;
}

export async function createLocalPayout(input: {
  paymentId: string;
  bookingId: string;
  driverUserId: string;
  externalId: string;
  amountCents: number;
  currency: string;
  country: string;
  method: 'bank_transfer' | 'instant_payment' | 'card' | 'cash_pick_up';
  flowType: 'B2C' | 'B2B' | 'P2P';
  idempotencyKey: string;
  metadata: Record<string, unknown>;
}) {
  const rows = await db
    .insert(payouts)
    .values({
      paymentId: input.paymentId,
      bookingId: input.bookingId,
      driverUserId: input.driverUserId,
      provider: 'dlocal',
      externalId: input.externalId,
      status: 'created',
      amountCents: input.amountCents,
      currency: input.currency,
      country: input.country,
      method: input.method,
      flowType: input.flowType,
      onHold: true,
      idempotencyKey: input.idempotencyKey,
      metadata: input.metadata,
    })
    .returning();

  const created = rows[0];
  if (!created) {
    throw new Error('Could not create local payout');
  }

  return created;
}

export async function getPayoutById(payoutId: string) {
  const rows = await db.select().from(payouts).where(eq(payouts.id, payoutId)).limit(1);
  return rows[0] ?? null;
}

export async function getPayoutByProviderReference(input: {
  providerPayoutId?: string;
  externalId?: string;
}) {
  if (input.providerPayoutId) {
    const rows = await db
      .select()
      .from(payouts)
      .where(
        and(eq(payouts.provider, 'dlocal'), eq(payouts.providerPayoutId, input.providerPayoutId)),
      )
      .limit(1);

    if (rows[0]) {
      return rows[0];
    }
  }

  if (!input.externalId) {
    return null;
  }

  const rows = await db
    .select()
    .from(payouts)
    .where(and(eq(payouts.provider, 'dlocal'), eq(payouts.externalId, input.externalId)))
    .limit(1);

  return rows[0] ?? null;
}

export async function updatePayoutFromProvider(input: {
  payoutId: string;
  providerPayoutId?: string;
  providerStatus: string;
  providerStatusCode?: string;
  providerStatusDetail?: string;
  status: PayoutStatus;
  onHold: boolean;
  metadata?: Record<string, unknown>;
}) {
  const now = new Date();
  const rows = await db
    .update(payouts)
    .set({
      providerPayoutId: input.providerPayoutId,
      providerStatus: input.providerStatus,
      providerStatusCode: input.providerStatusCode,
      providerStatusDetail: input.providerStatusDetail,
      status: input.status,
      onHold: input.onHold,
      metadata: input.metadata ?? {},
      releasedAt: input.status === 'pending' && !input.onHold ? now : undefined,
      paidAt: input.status === 'paid' ? now : undefined,
      failedAt: input.status === 'failed' ? now : undefined,
      updatedAt: now,
    })
    .where(eq(payouts.id, input.payoutId))
    .returning();

  return rows[0] ?? null;
}

export async function markPaymentEscrowReleased(paymentId: string) {
  await db
    .update(payments)
    .set({ escrowStatus: 'released', settled: true, releasedAt: new Date(), updatedAt: new Date() })
    .where(eq(payments.id, paymentId));
}
