import { z } from 'zod';

import {
  dlocalArgentinaPayoutBeneficiarySchema,
  dlocalArgentinaPayoutRemitterSchema,
} from '@car/integrations';

import { ApiError } from '../../lib/http-error';

export const createPaymentSchema = z.object({
  bookingId: z.string().uuid(),
  paymentMethodId: z.string().min(2).max(16).default('CARD'),
  paymentMethodFlow: z.enum(['DIRECT', 'REDIRECT']).default('REDIRECT'),
  payerDocument: z.string().min(4).max(30),
  payerPhone: z.string().max(32).optional(),
  cardToken: z.string().max(160).optional(),
  cardId: z.string().max(160).optional(),
  cvvToken: z.string().max(160).optional(),
  clientIdempotencyKey: z.string().min(8).max(42).optional(),
  deviceId: z.string().max(40).optional(),
  payerIp: z.string().max(64).optional(),
});

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;

export const createPayoutSchema = z.object({
  paymentId: z.string().uuid(),
  paymentMethodId: z.enum(['BANK_TRANSFER', 'INSTANT_PAYMENT', 'CARD', 'CASH_PICK_UP']),
  country: z.literal('AR').default('AR'),
  currency: z.literal('ARS').default('ARS'),
  purpose: z.string().min(2).max(80).default('REMITTANCES'),
  flowType: z.enum(['B2C', 'B2B', 'P2P']).default('B2C'),
  beneficiary: dlocalArgentinaPayoutBeneficiarySchema,
  remitter: dlocalArgentinaPayoutRemitterSchema.optional(),
});

export type CreatePayoutInput = z.infer<typeof createPayoutSchema>;

export type PaymentStatus =
  | 'created'
  | 'pending'
  | 'authorized'
  | 'paid'
  | 'failed'
  | 'cancelled'
  | 'refunded'
  | 'partially_refunded'
  | 'chargeback';

export type PaymentEscrowStatus =
  | 'none'
  | 'held'
  | 'release_pending'
  | 'released'
  | 'refunded'
  | 'disputed';

export type PayoutStatus =
  | 'created'
  | 'pending'
  | 'on_hold'
  | 'compliance_hold'
  | 'delivered'
  | 'paid'
  | 'failed'
  | 'cancelled';

export type PublicPayment = {
  id: string;
  bookingId: string;
  provider: 'dlocal' | 'mercado_pago' | 'stripe' | 'manual_transfer';
  status: PaymentStatus;
  escrowStatus: PaymentEscrowStatus;
  currency: string;
  grossAmountCents: number;
  platformFeeCents: number;
  driverAmountCents: number;
  checkoutUrl: string | null;
  providerStatus: string | null;
  providerStatusCode: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export class PaymentServiceError extends ApiError {
  constructor(statusCode: number, code: string, message: string) {
    super(statusCode, code, message);
  }
}
