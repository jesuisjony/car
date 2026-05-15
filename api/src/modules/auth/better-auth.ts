import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { eq } from 'drizzle-orm';
import { betterAuth } from 'better-auth';
import { phoneNumber } from 'better-auth/plugins';

import { env } from '../../config/env';
import { db } from '../../lib/db';
import { accounts, sessions, users, verifications, verificationStatusEnum } from '../../db/schema';
import {
  isTwilioVerifyConfigured,
  sendTwilioOtp,
  validatePhoneNumberE164,
  verifyTwilioOtp,
} from './twilio-verify';
import { normalizePhoneForStorage } from '../../lib/phone';

const PHONE_VERIFIED_STATUS = verificationStatusEnum.enumValues.includes('phone_verified')
  ? 'phone_verified'
  : 'unverified';

function splitCsv(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function getGoogleClientIds(): string[] {
  const candidates = [
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_WEB_CLIENT_ID,
    env.GOOGLE_IOS_CLIENT_ID,
    env.GOOGLE_ANDROID_CLIENT_ID,
  ];

  return candidates.filter((value): value is string => Boolean(value));
}

const socialProviders: Record<string, Record<string, unknown>> = {};
const googleClientIds = getGoogleClientIds();

if (googleClientIds.length > 0 && env.GOOGLE_CLIENT_SECRET) {
  socialProviders.google = {
    clientId: googleClientIds.length === 1 ? googleClientIds[0] : googleClientIds,
    clientSecret: env.GOOGLE_CLIENT_SECRET,
    scope: ['openid', 'email', 'profile'],
    prompt: 'select_account',
  };
}

if (env.APPLE_CLIENT_ID && env.APPLE_CLIENT_SECRET) {
  socialProviders.apple = {
    clientId: env.APPLE_CLIENT_ID,
    clientSecret: env.APPLE_CLIENT_SECRET,
    scope: ['name', 'email'],
  };
}

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  basePath: env.BETTER_AUTH_BASE_PATH,
  trustedOrigins: splitCsv(env.BETTER_AUTH_TRUSTED_ORIGINS),
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: {
      user: users,
      session: sessions,
      account: accounts,
      verification: verifications,
    },
  }),
  advanced: {
    database: {
      generateId: false,
    },
  },
  user: {
    modelName: 'users',
    fields: {
      name: 'fullName',
      email: 'email',
      emailVerified: 'emailVerified',
      image: 'image',
      createdAt: 'createdAt',
      updatedAt: 'updatedAt',
    },
    additionalFields: {
      phoneNumber: {
        type: 'string',
        required: false,
      },
      phoneNumberVerified: {
        type: 'boolean',
        required: false,
        defaultValue: false,
        input: false,
      },
      dni: {
        type: 'string',
        required: false,
      },
      trustScore: {
        type: 'number',
        required: false,
        defaultValue: 0,
        input: false,
      },
      verificationStatus: {
        type: 'string',
        required: false,
        defaultValue: 'unverified',
        input: false,
      },
    },
  },
  emailAndPassword: {
    enabled: true,
  },
  socialProviders,
  plugins: [
    phoneNumber({
      otpLength: 6,
      expiresIn: 300,
      allowedAttempts: 3,
      phoneNumberValidator: (phone) => validatePhoneNumberE164(phone),
      sendOTP: async ({ phoneNumber }) => {
        if (!isTwilioVerifyConfigured()) {
          throw new Error('Twilio Verify is not configured');
        }

        await sendTwilioOtp({
          phoneNumber,
          channel: env.TWILIO_VERIFY_DEFAULT_CHANNEL,
        });
      },
      verifyOTP: async ({ phoneNumber, code }) => {
        if (!isTwilioVerifyConfigured()) {
          throw new Error('Twilio Verify is not configured');
        }

        return await verifyTwilioOtp({ phoneNumber, code });
      },
      callbackOnVerification: async ({ phoneNumber, user }) => {
        const normalizedPhone = normalizePhoneForStorage(phoneNumber);

        if (!normalizedPhone) {
          throw new Error('Phone number must be valid and in E.164 format');
        }

        await db
          .update(users)
          .set({
            phoneNumber: normalizedPhone.e164,
            phoneNumberVerified: true,
            countryCode: normalizedPhone.country,
            verificationStatus: PHONE_VERIFIED_STATUS,
            updatedAt: new Date(),
          })
          .where(eq(users.id, user.id));
      },
    }),
  ],
});

export function buildBetterAuthPath(pathname: string): string {
  const normalizedBase = env.BETTER_AUTH_BASE_PATH.endsWith('/')
    ? env.BETTER_AUTH_BASE_PATH.slice(0, -1)
    : env.BETTER_AUTH_BASE_PATH;

  const normalizedPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${normalizedBase}${normalizedPath}`;
}
