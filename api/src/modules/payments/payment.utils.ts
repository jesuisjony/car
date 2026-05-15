import type { DlocalPayinStatus, DlocalPayoutStatus } from '@car/integrations-ar';

import type {
  PaymentEscrowStatus,
  PaymentStatus,
  PayoutStatus,
  PublicPayment,
} from './payment.types';

const SENSITIVE_KEYS = new Set([
  'authorization',
  'x-trans-key',
  'secret',
  'secretKey',
  'client_secret',
  'number',
  'cvv',
  'encrypted_data',
  'bank_account',
  'document',
]);

export function centsToDlocalAmount(cents: number): number {
  return Number((cents / 100).toFixed(2));
}

export function dlocalAmountToCents(amount: number): number {
  return Math.round(amount * 100);
}

export function calculatePlatformFeeCents(grossAmountCents: number, feeBps: number): number {
  return Math.round((grossAmountCents * feeBps) / 10_000);
}

export function buildPaymentAmounts(
  grossAmountCents: number,
  feeBps: number,
): {
  grossAmountCents: number;
  platformFeeCents: number;
  driverAmountCents: number;
} {
  const platformFeeCents = calculatePlatformFeeCents(grossAmountCents, feeBps);
  return {
    grossAmountCents,
    platformFeeCents,
    driverAmountCents: grossAmountCents - platformFeeCents,
  };
}

export function buildDlocalIdempotencyKey(prefix: string, stableId: string): string {
  const compact = stableId.replace(/-/g, '');
  return `${prefix}_${compact}`.slice(0, 42);
}

export function mapDlocalPaymentStatus(status: DlocalPayinStatus): {
  status: PaymentStatus;
  escrowStatus: PaymentEscrowStatus;
} {
  switch (status) {
    case 'PAID':
    case 'AUTHORIZED':
      return { status: status === 'AUTHORIZED' ? 'authorized' : 'paid', escrowStatus: 'held' };
    case 'PENDING':
    case 'VERIFIED':
      return { status: 'pending', escrowStatus: 'none' };
    case 'CANCELLED':
      return { status: 'cancelled', escrowStatus: 'none' };
    case 'REJECTED':
      return { status: 'failed', escrowStatus: 'none' };
  }
}

export function mapDlocalPayoutStatus(status: DlocalPayoutStatus): PayoutStatus {
  switch (status) {
    case 'PENDING':
      return 'pending';
    case 'PAID':
      return 'paid';
    case 'REJECTED':
      return 'failed';
    case 'CANCELLED':
      return 'cancelled';
    case 'DELIVERED':
      return 'delivered';
    case 'ON_HOLD':
      return 'on_hold';
    case 'ON_HOLD_BY_COMPLIANCE':
      return 'compliance_hold';
  }
}

export function redactPaymentPayload(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => redactPaymentPayload(item));
  }

  if (!value || typeof value !== 'object') {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([key, item]) => [
      key,
      SENSITIVE_KEYS.has(key) ? '[REDACTED]' : redactPaymentPayload(item),
    ]),
  );
}

export function toPublicPayment(payment: PublicPayment): PublicPayment {
  return {
    id: payment.id,
    bookingId: payment.bookingId,
    provider: payment.provider,
    status: payment.status,
    escrowStatus: payment.escrowStatus,
    currency: payment.currency,
    grossAmountCents: payment.grossAmountCents,
    platformFeeCents: payment.platformFeeCents,
    driverAmountCents: payment.driverAmountCents,
    checkoutUrl: payment.checkoutUrl,
    providerStatus: payment.providerStatus,
    providerStatusCode: payment.providerStatusCode,
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
  };
}
