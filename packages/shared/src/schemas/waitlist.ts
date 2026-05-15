import { z } from 'zod';

export const waitlistSourceSchema = z.enum(['waitlist', 'contact']);

export const waitlistLeadSchema = z.object({
  source: waitlistSourceSchema.default('waitlist'),
  name: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  email: z
    .string()
    .trim()
    .email()
    .max(320)
    .transform((value) => value.toLowerCase()),
  phone: z
    .string()
    .trim()
    .min(6)
    .max(40)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  city: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  companyWebsite: z
    .string()
    .trim()
    .max(0)
    .optional()
    .transform(() => undefined),
});

export type WaitlistSource = z.infer<typeof waitlistSourceSchema>;
export type WaitlistLeadInput = z.input<typeof waitlistLeadSchema>;
export type WaitlistLead = z.output<typeof waitlistLeadSchema>;
