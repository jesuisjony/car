import { z } from 'zod';

export const checkoutRequestSchema = z.object({
  title: z.string().min(2),
  unitPriceArsCents: z.number().int().positive(),
  quantity: z.number().int().positive(),
  payerEmail: z.string().email(),
});

export type CheckoutRequest = z.infer<typeof checkoutRequestSchema>;
