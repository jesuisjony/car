import { randomUUID } from 'node:crypto';

import { z } from 'zod';

const checkoutInputSchema = z.object({
  title: z.string().min(2),
  unitPriceArsCents: z.number().int().positive(),
  quantity: z.number().int().positive(),
  payerEmail: z.string().email(),
  successUrl: z.string().url(),
  failureUrl: z.string().url(),
  pendingUrl: z.string().url(),
  accessToken: z.string().min(1).optional(),
  notificationUrl: z.string().url().optional(),
  externalReference: z.string().min(1).optional(),
});

export type MercadoPagoCheckoutInput = z.infer<typeof checkoutInputSchema>;

export async function createMercadoPagoCheckoutPreference(
  input: MercadoPagoCheckoutInput,
): Promise<{ provider: 'mercado_pago'; checkoutUrl: string; externalReference: string }> {
  const payload = checkoutInputSchema.parse(input);
  const externalReference = payload.externalReference ?? `mp-${Date.now()}`;

  if (!payload.accessToken) {
    return {
      provider: 'mercado_pago',
      checkoutUrl: `${payload.successUrl}?external_reference=${externalReference}`,
      externalReference,
    };
  }

  const response = await fetch('https://api.mercadopago.com/checkout/preferences', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${payload.accessToken}`,
      'Content-Type': 'application/json',
      'X-Idempotency-Key': randomUUID(),
    },
    body: JSON.stringify({
      items: [
        {
          title: payload.title,
          quantity: payload.quantity,
          currency_id: 'ARS',
          unit_price: Number((payload.unitPriceArsCents / 100).toFixed(2)),
        },
      ],
      payer: {
        email: payload.payerEmail,
      },
      back_urls: {
        success: payload.successUrl,
        failure: payload.failureUrl,
        pending: payload.pendingUrl,
      },
      auto_return: 'approved',
      external_reference: externalReference,
      ...(payload.notificationUrl ? { notification_url: payload.notificationUrl } : {}),
    }),
  });

  if (!response.ok) {
    throw new Error(`Mercado Pago preference creation failed with status ${response.status}`);
  }

  const preference = (await response.json()) as {
    id?: string;
    init_point?: string;
    sandbox_init_point?: string;
  };

  const checkoutUrl = preference.init_point ?? preference.sandbox_init_point;
  if (!checkoutUrl) {
    throw new Error('Mercado Pago preference response did not include a checkout URL');
  }

  return {
    provider: 'mercado_pago',
    checkoutUrl,
    externalReference,
  };
}
