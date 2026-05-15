import {
  DlocalPayinsClient,
  DlocalPayoutsClient,
  type DlocalPayinPayment,
  type DlocalPayinPaymentRequest,
  type DlocalPayout,
  type DlocalPayoutRequest,
  type DlocalRefund,
  type DlocalRefundRequest,
} from '@car/integrations-ar';

import { env } from '../../config/env';
import { PaymentServiceError } from './payment.types';

function requireEnv(value: string | undefined, name: string): string {
  if (!value) {
    throw new PaymentServiceError(503, 'DLOCAL_NOT_CONFIGURED', `${name} is not configured`);
  }

  return value;
}

export function buildDlocalPayinsClient(): DlocalPayinsClient {
  return new DlocalPayinsClient({
    baseUrl: env.DLOCAL_PAYINS_BASE_URL,
    xLogin: requireEnv(env.DLOCAL_PAYINS_X_LOGIN, 'DLOCAL_PAYINS_X_LOGIN'),
    xTransKey: requireEnv(env.DLOCAL_PAYINS_X_TRANS_KEY, 'DLOCAL_PAYINS_X_TRANS_KEY'),
    secretKey: requireEnv(env.DLOCAL_PAYINS_SECRET_KEY, 'DLOCAL_PAYINS_SECRET_KEY'),
    userAgent: 'Car API / 0.1.0',
  });
}

export function buildDlocalPayoutsClient(): DlocalPayoutsClient {
  return new DlocalPayoutsClient({
    baseUrl: env.DLOCAL_PAYOUTS_BASE_URL,
    clientId: requireEnv(env.DLOCAL_PAYOUTS_CLIENT_ID, 'DLOCAL_PAYOUTS_CLIENT_ID'),
    clientSecret: requireEnv(env.DLOCAL_PAYOUTS_CLIENT_SECRET, 'DLOCAL_PAYOUTS_CLIENT_SECRET'),
  });
}

export async function createDlocalPayin(
  payload: DlocalPayinPaymentRequest,
  idempotencyKey: string,
): Promise<DlocalPayinPayment> {
  return buildDlocalPayinsClient().createPayment(payload, { idempotencyKey });
}

export async function getDlocalPayin(providerPaymentId: string): Promise<DlocalPayinPayment> {
  return buildDlocalPayinsClient().getPayment(providerPaymentId);
}

export async function createDlocalRefund(
  payload: DlocalRefundRequest,
  idempotencyKey: string,
): Promise<DlocalRefund> {
  return buildDlocalPayinsClient().createRefund(payload, idempotencyKey);
}

export async function submitDlocalPayout(payload: DlocalPayoutRequest): Promise<DlocalPayout> {
  return buildDlocalPayoutsClient().submitPayout(payload);
}

export async function releaseDlocalPayout(providerPayoutId: string): Promise<DlocalPayout> {
  return buildDlocalPayoutsClient().releasePayout(providerPayoutId);
}

export async function getDlocalPayout(identifier: string): Promise<DlocalPayout> {
  return buildDlocalPayoutsClient().getPayout(identifier);
}
