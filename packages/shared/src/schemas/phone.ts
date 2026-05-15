import { z } from 'zod';

import {
  DEFAULT_PHONE_COUNTRY,
  SUPPORTED_PHONE_COUNTRIES,
  isValidPhoneNumber,
  normalizePhoneNumber,
  normalizePhoneNumberForCountry,
  type SupportedPhoneCountry,
} from '../utils/phone';

export const phoneCountrySchema = z.enum(SUPPORTED_PHONE_COUNTRIES);

export const phoneNumberInputSchema = z
  .string()
  .trim()
  .min(6, 'Phone number is too short')
  .max(24, 'Phone number is too long');

export const phoneNumberE164Schema = z
  .string()
  .trim()
  .refine((value) => normalizePhoneNumber(value) !== null, {
    message: 'Phone number must be valid',
  })
  .transform((value) => normalizePhoneNumber(value)!);

export const phoneWithCountrySchema = z
  .object({
    phoneNumber: phoneNumberInputSchema,
    phoneCountry: phoneCountrySchema.default(DEFAULT_PHONE_COUNTRY),
  })
  .superRefine(({ phoneNumber, phoneCountry }, context) => {
    if (!isValidPhoneNumber(phoneNumber, phoneCountry)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['phoneNumber'],
        message: 'Phone number is not valid for the selected country',
      });
    }
  });

export const optionalPhoneWithCountrySchema = z
  .object({
    phoneNumber: z.string().trim().optional(),
    phoneCountry: phoneCountrySchema.default(DEFAULT_PHONE_COUNTRY),
  })
  .superRefine(({ phoneNumber, phoneCountry }, context) => {
    const normalizedInput = phoneNumber?.trim();

    if (!normalizedInput) {
      return;
    }

    if (!isValidPhoneNumber(normalizedInput, phoneCountry)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['phoneNumber'],
        message: 'Phone number is not valid for the selected country',
      });
    }
  });

export function normalizePhoneInputForStorage(
  phoneNumber: string,
  phoneCountry: SupportedPhoneCountry = DEFAULT_PHONE_COUNTRY,
): string | null {
  return normalizePhoneNumberForCountry(phoneNumber, phoneCountry);
}

export type PhoneWithCountryInput = z.infer<typeof phoneWithCountrySchema>;
export type OptionalPhoneWithCountryInput = z.infer<typeof optionalPhoneWithCountrySchema>;
