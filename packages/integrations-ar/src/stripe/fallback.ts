export type StripeFallbackPaymentInput = {
  amountArsCents: number;
  currency: 'ars' | 'usd';
  customerEmail: string;
};

export async function createStripeFallbackPayment(input: StripeFallbackPaymentInput): Promise<{
  provider: 'stripe';
  paymentIntentId: string;
}> {
  return {
    provider: 'stripe',
    paymentIntentId: `pi_${Date.now()}_${Math.round(input.amountArsCents)}`,
  };
}
