import { z } from 'zod';

import {
  DEFAULT_PHONE_COUNTRY,
  isValidPhoneNumber,
  normalizePhoneNumberForCountry,
} from '../utils/phone';
import { phoneCountrySchema, phoneNumberE164Schema, phoneNumberInputSchema } from './phone';

export type PasswordRequirement = {
  id: 'length' | 'letter' | 'number';
  label: string;
  isMet: boolean;
};

export type PasswordStrength = {
  score: 0 | 1 | 2 | 3;
  label: 'Too weak' | 'Weak' | 'Good' | 'Strong';
  requirements: PasswordRequirement[];
  isValid: boolean;
};

export function getPasswordStrength(password: string): PasswordStrength {
  const requirements: PasswordRequirement[] = [
    {
      id: 'length',
      label: 'At least 8 characters',
      isMet: password.length >= 8,
    },
    {
      id: 'letter',
      label: 'At least one letter',
      isMet: /[A-Za-z]/.test(password),
    },
    {
      id: 'number',
      label: 'At least one number',
      isMet: /\d/.test(password),
    },
  ];
  const score = requirements.filter((requirement) => requirement.isMet).length as 0 | 1 | 2 | 3;
  const labels: Record<PasswordStrength['score'], PasswordStrength['label']> = {
    0: 'Too weak',
    1: 'Too weak',
    2: 'Weak',
    3: password.length >= 12 ? 'Strong' : 'Good',
  };

  return {
    score,
    label: labels[score],
    requirements,
    isValid: requirements.every((requirement) => requirement.isMet),
  };
}

export const passwordSchema = z
  .string()
  .refine((password) => getPasswordStrength(password).isValid, {
    message: 'Password must be at least 8 characters and include a letter and a number',
  });

export const signInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const signUpSchema = z
  .object({
    fullName: z.string().min(2),
    email: z.string().email(),
    password: passwordSchema,
    dni: z.string().min(7).max(12),
    phoneCountry: phoneCountrySchema.default(DEFAULT_PHONE_COUNTRY),
    phoneNumber: z.preprocess((value) => {
      if (typeof value !== 'string') {
        return value;
      }

      const trimmed = value.trim();
      return trimmed.length > 0 ? trimmed : undefined;
    }, phoneNumberInputSchema.optional()),
  })
  .superRefine(({ phoneNumber, phoneCountry }, context) => {
    if (!phoneNumber) {
      return;
    }

    if (!isValidPhoneNumber(phoneNumber, phoneCountry)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['phoneNumber'],
        message: 'Phone number is not valid for the selected country',
      });
    }
  });

export const authProviderSchema = z.enum(['email_password', 'google', 'apple', 'telegram']);

export const phoneOtpChannelSchema = z.enum(['sms', 'whatsapp']);

export const phoneOtpSendSchema = z
  .object({
    phoneCountry: phoneCountrySchema.default(DEFAULT_PHONE_COUNTRY),
    phoneNumber: phoneNumberInputSchema,
    channel: phoneOtpChannelSchema,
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

export const phoneOtpVerifySchema = z.object({
  phoneNumber: phoneNumberE164Schema,
  code: z.string().min(4).max(10),
});

export const authUserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  fullName: z.string().optional(),
  phoneNumber: phoneNumberE164Schema.optional(),
  phoneNumberVerified: z.boolean().optional(),
  verificationStatus: z.string().optional(),
});

export function getNormalizedSignUpPhone(input: SignUpInput): string | null {
  if (!input.phoneNumber) {
    return null;
  }

  return normalizePhoneNumberForCountry(input.phoneNumber, input.phoneCountry);
}

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
export type AuthProvider = z.infer<typeof authProviderSchema>;
export type PhoneOtpChannel = z.infer<typeof phoneOtpChannelSchema>;
export type PhoneOtpSendInput = z.infer<typeof phoneOtpSendSchema>;
export type PhoneOtpVerifyInput = z.infer<typeof phoneOtpVerifySchema>;
export type AuthUser = z.infer<typeof authUserSchema>;
