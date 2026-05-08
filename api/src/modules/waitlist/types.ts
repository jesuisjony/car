import { z } from 'zod';

export const waitlistSignupInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(6).max(24),
  city: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
});

export type WaitlistSignupInput = z.infer<typeof waitlistSignupInputSchema>;

export type WaitlistMessageStatus = 'sent' | 'failed' | 'skipped';

export type WaitlistSignupResult = {
  contact: {
    id: string;
    name: string;
    phone: string;
    city: string | null;
    status: string;
    firstMessageSent: boolean;
    createdAt: string;
  };
  message: {
    status: WaitlistMessageStatus;
    sent: boolean;
    reason?: string;
  };
};
