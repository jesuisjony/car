import { describe, expect, it } from 'vitest';

import {
  buildDlocalIdempotencyKey,
  buildPaymentAmounts,
  centsToDlocalAmount,
  dlocalAmountToCents,
  mapDlocalPaymentStatus,
  mapDlocalPayoutStatus,
  redactPaymentPayload,
} from '../../src/modules/payments/payment.utils';
import { createPayoutSchema } from '../../src/modules/payments/payment.types';

describe('payment utilities', () => {
  it('converts cents and dLocal decimal amounts consistently', () => {
    expect(centsToDlocalAmount(12345)).toBe(123.45);
    expect(dlocalAmountToCents(123.45)).toBe(12345);
  });

  it('calculates transparent platform and driver amounts', () => {
    expect(buildPaymentAmounts(10_000, 1_000)).toEqual({
      grossAmountCents: 10_000,
      platformFeeCents: 1_000,
      driverAmountCents: 9_000,
    });
  });

  it('keeps dLocal idempotency keys within the provider limit', () => {
    const key = buildDlocalIdempotencyKey('pay', '11111111-2222-3333-4444-555555555555');
    expect(key.length).toBeLessThanOrEqual(42);
    expect(key).toMatch(/^pay_/);
  });

  it('maps dLocal PayIn statuses to local payment and escrow states', () => {
    expect(mapDlocalPaymentStatus('PAID')).toEqual({ status: 'paid', escrowStatus: 'held' });
    expect(mapDlocalPaymentStatus('AUTHORIZED')).toEqual({
      status: 'authorized',
      escrowStatus: 'held',
    });
    expect(mapDlocalPaymentStatus('REJECTED')).toEqual({ status: 'failed', escrowStatus: 'none' });
    expect(mapDlocalPaymentStatus('CANCELLED')).toEqual({
      status: 'cancelled',
      escrowStatus: 'none',
    });
  });

  it('maps dLocal payout statuses to local payout states', () => {
    expect(mapDlocalPayoutStatus('ON_HOLD')).toBe('on_hold');
    expect(mapDlocalPayoutStatus('ON_HOLD_BY_COMPLIANCE')).toBe('compliance_hold');
    expect(mapDlocalPayoutStatus('PAID')).toBe('paid');
  });

  it('redacts sensitive provider payload fields recursively', () => {
    expect(
      redactPaymentPayload({
        authorization: 'secret',
        card: { number: '4111111111111111', cvv: '123', last4: '1111' },
        beneficiary: { document: { id: '123' } },
      }),
    ).toEqual({
      authorization: '[REDACTED]',
      card: { number: '[REDACTED]', cvv: '[REDACTED]', last4: '1111' },
      beneficiary: { document: '[REDACTED]' },
    });
  });

  it('validates Argentina dLocal payout beneficiary structure', () => {
    expect(() =>
      createPayoutSchema.parse({
        paymentId: '11111111-2222-3333-8444-555555555555',
        paymentMethodId: 'BANK_TRANSFER',
        beneficiary: {
          first_name: 'Juana',
          last_name: 'Azurduy',
          document: { type: 'DNI', id: '12345678' },
          bank_account: { cbu: '1234567890123456789012' },
        },
      }),
    ).not.toThrow();

    expect(() =>
      createPayoutSchema.parse({
        paymentId: '11111111-2222-3333-8444-555555555555',
        paymentMethodId: 'BANK_TRANSFER',
        beneficiary: {
          first_name: 'Juana',
          last_name: 'Azurduy',
          document: { id: '12345678' },
          bank_account: {},
        },
      }),
    ).toThrowError();
  });
});
