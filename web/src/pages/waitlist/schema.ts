import { z } from 'zod';

export const waitlistFormSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(120, 'Name is too long'),
  email: z.string().trim().email('Enter a valid email'),
  location: z.string().trim().max(120, 'Province / City is too long').optional(),
  phone: z.string().trim().max(40, 'Phone is too long').optional(),
});

export type WaitlistFormValues = z.infer<typeof waitlistFormSchema>;

export type WaitlistPayload = {
  name: string;
  email: string;
  location?: string;
  phone?: string;
};

export function toWaitlistPayload(values: WaitlistFormValues): WaitlistPayload {
  const location = values.location?.trim();
  const phone = values.phone?.trim();

  return {
    name: values.name.trim(),
    email: values.email.trim(),
    location: location ? location : undefined,
    phone: phone ? phone : undefined,
  };
}
