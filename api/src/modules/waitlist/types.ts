import { waitlistLeadSchema, type WaitlistLeadInput } from '@car/shared';

export const waitlistSignupInputSchema = waitlistLeadSchema;

export type WaitlistSignupInput = WaitlistLeadInput;

export type WaitlistMessageStatus = 'sent' | 'failed' | 'skipped';

export type WaitlistSignupResult = {
  contact: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    city: string | null;
    source: string;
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
