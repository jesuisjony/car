import { z } from 'zod';

export const dlocalPayinStatusSchema = z.enum([
  'PENDING',
  'PAID',
  'REJECTED',
  'CANCELLED',
  'AUTHORIZED',
  'VERIFIED',
]);

export type DlocalPayinStatus = z.infer<typeof dlocalPayinStatusSchema>;

export const dlocalPayoutStatusSchema = z.enum([
  'PENDING',
  'PAID',
  'REJECTED',
  'CANCELLED',
  'DELIVERED',
  'ON_HOLD',
  'ON_HOLD_BY_COMPLIANCE',
]);

export type DlocalPayoutStatus = z.infer<typeof dlocalPayoutStatusSchema>;

export const dlocalPayinPaymentSchema = z
  .object({
    id: z.string(),
    amount: z.number(),
    currency: z.string(),
    country: z.string().optional(),
    payment_method_id: z.string().optional(),
    payment_method_type: z.string().optional(),
    payment_method_flow: z.string().optional(),
    status: dlocalPayinStatusSchema,
    status_code: z.string().optional(),
    status_detail: z.string().optional(),
    order_id: z.string(),
    notification_url: z.string().optional(),
    redirect_url: z.string().optional(),
    created_date: z.string().optional(),
    approved_date: z.string().optional(),
    refunds: z.array(z.unknown()).optional(),
  })
  .passthrough();

export type DlocalPayinPayment = z.infer<typeof dlocalPayinPaymentSchema>;

export const dlocalRefundSchema = z
  .object({
    id: z.string(),
    payment_id: z.string(),
    order_refund_id: z.string().optional(),
    status: z.string(),
    currency: z.string().optional(),
    amount: z.number().optional(),
    status_code: z.union([z.string(), z.number()]).optional(),
    status_detail: z.string().optional(),
    amount_refunded: z.number().optional(),
    notification_url: z.string().optional(),
  })
  .passthrough();

export type DlocalRefund = z.infer<typeof dlocalRefundSchema>;

export const dlocalPayoutSchema = z
  .object({
    id: z.string(),
    external_id: z.string(),
    status: dlocalPayoutStatusSchema,
    status_code: z.string().optional(),
    status_detail: z.string().optional(),
    created_date: z.string().optional(),
    last_updated: z.string().optional(),
    payment_method_id: z.string().optional(),
    flow_type: z.string().optional(),
    country: z.string().optional(),
    currency: z.string().optional(),
    currency_to_pay: z.string().optional(),
    amount: z.number().optional(),
    purpose: z.string().optional(),
    statement_descriptor: z.string().optional(),
    description: z.string().optional(),
    on_hold: z.boolean().optional(),
    notification_url: z.string().optional(),
    amount_details: z.unknown().optional(),
  })
  .passthrough();

export type DlocalPayout = z.infer<typeof dlocalPayoutSchema>;

export type DlocalPayinsCredentials = {
  baseUrl: string;
  xLogin: string;
  xTransKey: string;
  secretKey: string;
  userAgent: string;
};

export type DlocalPayoutsCredentials = {
  baseUrl: string;
  clientId: string;
  clientSecret: string;
};

export type DlocalPayinPaymentRequest = {
  amount: number;
  currency: string;
  country: string;
  payment_method_id: string;
  payment_method_flow: 'DIRECT' | 'REDIRECT';
  payer: {
    name: string;
    email: string;
    document: string;
    phone?: string;
    user_reference?: string;
    ip?: string;
    device_id?: string;
  };
  order_id: string;
  description?: string;
  notification_url: string;
  callback_url?: string;
  card?: {
    token?: string;
    card_id?: string;
    cvv_token?: string;
    holder_name?: string;
    encrypted_data?: string;
    capture?: boolean;
    save?: boolean;
  };
  additional_risk_data?: Record<string, unknown>;
};

export type DlocalRefundRequest = {
  payment_id: string;
  amount?: number;
  currency?: string;
  description?: string;
  order_refund_id?: string;
  notification_url?: string;
};

export type DlocalPayoutRequest = {
  external_id: string;
  payment_method_id: 'BANK_TRANSFER' | 'INSTANT_PAYMENT' | 'CARD' | 'CASH_PICK_UP';
  flow_type: 'B2C' | 'B2B' | 'P2P';
  country: string;
  currency: string;
  currency_to_pay?: string;
  amount: number;
  purpose: string;
  statement_descriptor?: string;
  description?: string;
  on_hold: boolean;
  notification_url?: string;
  beneficiary: Record<string, unknown>;
  remitter?: Record<string, unknown>;
};
