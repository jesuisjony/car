import { z } from 'zod';

import { waitlistLeadSchema } from '../../../../packages/shared/src/schemas/waitlist';

export const waitlistFormSchema = waitlistLeadSchema.pick({ email: true, city: true }).extend({
  email: z.string().trim().email('Enter a valid email'),
  city: z.string().trim().min(2, 'City is required').max(80, 'City is too long'),
  companyWebsite: z.string().max(0).optional(),
});

export type WaitlistFormValues = z.infer<typeof waitlistFormSchema>;

export const contactFormSchema = waitlistLeadSchema
  .pick({ name: true, email: true, phone: true, city: true })
  .extend({
    name: z.string().trim().min(2, 'Name is required').max(120, 'Name is too long'),
    email: z.string().trim().email('Enter a valid email'),
    phone: z.string().trim().max(40, 'Phone is too long').optional(),
    city: z.string().trim().min(2, 'City is required').max(80, 'City is too long'),
    message: z.string().trim().max(500, 'Message is too long').optional(),
    companyWebsite: z.string().max(0).optional(),
    preferredLanguage: z.string().optional(), // For future i18n of marketing communications
  });

export type ContactFormValues = z.infer<typeof contactFormSchema>;

export type LeadPayload = {
  source: 'waitlist' | 'contact';
  name: string;
  email: string;
  city: string;
  phone?: string;
  companyWebsite?: string;
};

export function toWaitlistPayload(values: WaitlistFormValues): LeadPayload {
  return {
    source: 'waitlist',
    name: 'Waitlist lead',
    email: values.email.trim(),
    city: values.city.trim(),
    companyWebsite: values.companyWebsite,
  };
}

export function toContactPayload(values: ContactFormValues): LeadPayload {
  return {
    source: 'contact',
    name: values.name.trim(),
    email: values.email.trim(),
    city: values.city.trim(),
    phone: values.phone?.trim() ? values.phone.trim() : undefined,
    companyWebsite: values.companyWebsite,
  };
}
