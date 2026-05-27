import { Elysia, t } from 'elysia';
import { eq, sql } from 'drizzle-orm';
import { z } from 'zod';

import {
  DEFAULT_PHONE_COUNTRY,
  PHONE_COUNTRY_OPTIONS,
  phoneCountrySchema,
  phoneOtpSendSchema,
  phoneOtpVerifySchema,
  signInSchema,
  signUpSchema,
} from '@car/shared';

import { env } from '../../config/env';
import { users } from '../../db/schema';
import { captureApiEvent } from '../../lib/analytics';
import { db } from '../../lib/db';
import { normalizePhoneForStorage } from '../../lib/phone';
import { consumeRateLimit } from '../../lib/rate-limit';
import { auth } from './better-auth';
import { EmailOtpError, sendEmailVerificationOtp, verifyEmailVerificationOtp } from './email-otp';
import {
  confirmSignupEmailOtp,
  sendSignupEmailOtp,
  verifySignupEmailOtp,
} from './signup-email-otp';
import {
  beginTelegramOidcFlow,
  completeTelegramOidcFlow,
  isTelegramConfigured,
} from './telegram-oidc';
import { type OtpChannel, validatePhoneNumberE164 } from './twilio-verify';
import {
  getPhoneOtpBackend,
  isPhoneOtpConfigured,
  sendPhoneOtp,
  verifyPhoneOtp,
} from './phone-otp-provider';

const OTP_SEND_WINDOW_MS = 30_000;
const OTP_MAX_SENDS_PER_WINDOW = 3;

type AuthRouteUser = {
  id: string;
  email?: string | null;
  emailVerified?: boolean;
  phoneNumber?: string | null;
  phoneNumberVerified?: boolean | null;
  verificationStatus?: string | null;
};

type AuthRouteSession = {
  id?: string;
  userId?: string;
};

type AuthEmailResult = {
  user: AuthRouteUser;
  session?: AuthRouteSession | null;
};

type AuthSocialResult = {
  url?: string;
};

function toHeaders(headers: Headers | Record<string, string | undefined>): Headers {
  if (headers instanceof Headers) {
    return headers;
  }

  const normalized = new Headers();
  for (const [key, value] of Object.entries(headers)) {
    if (value !== undefined) {
      normalized.set(key, value);
    }
  }

  return normalized;
}

function getClientIp(request: Request): string {
  const forwardedFor =
    request.headers.get('cf-connecting-ip') ?? request.headers.get('x-forwarded-for');
  const firstForwardedIp = forwardedFor?.split(',')[0]?.trim();

  return firstForwardedIp || request.headers.get('x-real-ip') || 'unknown-ip';
}

function buildOtpRateLimitKey(ip: string, phoneNumber: string): string {
  return `${ip}:${phoneNumber}`;
}

function isOtpChannel(value: string): value is OtpChannel {
  return value === 'sms' || value === 'whatsapp';
}

function toEmailOtpHttpError(status: (code: number, value: unknown) => unknown, error: unknown) {
  if (error instanceof EmailOtpError) {
    if (error.code === 'EMAIL_OTP_COOLDOWN_ACTIVE') {
      return status(429, {
        message: error.message,
        code: error.code,
        retryAfterSeconds: error.retryAfterSeconds,
      });
    }

    if (error.code === 'EMAIL_OTP_USER_NOT_FOUND') {
      return status(404, {
        message: error.message,
        code: error.code,
      });
    }

    if (error.code === 'EMAIL_OTP_DELIVERY_FAILED') {
      return status(502, {
        message: error.message,
        code: error.code,
      });
    }

    return status(400, {
      message: error.message,
      code: error.code,
    });
  }

  return status(500, {
    message: error instanceof Error ? error.message : 'Unexpected email OTP error',
    code: 'EMAIL_OTP_UNKNOWN_ERROR',
  });
}

const profileUpdateSchema = z
  .object({
    fullName: z.string().min(2).max(120).optional(),
    dni: z.string().min(7).max(12).optional(),
    phoneNumber: z.string().trim().optional(),
    phoneCountry: phoneCountrySchema.optional(),
    bio: z.string().max(500).optional(),
    preferredLanguage: (await import('@car/shared')).LanguageCodeSchema.optional(),
  })
  .superRefine(({ phoneNumber, phoneCountry }, context) => {
    const normalizedInput = phoneNumber?.trim();

    if (!normalizedInput) {
      return;
    }

    if (!normalizePhoneForStorage(normalizedInput, phoneCountry ?? DEFAULT_PHONE_COUNTRY)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['phoneNumber'],
        message: 'Phone number is not valid for the selected country',
      });
    }
  });

export const authRoutes = new Elysia({ prefix: '/auth' })
  .post(
    '/login',
    async ({ body, headers, status }) => {
      const parsed = signInSchema.parse(body);

      if (env.NODE_ENV === 'test') {
        return {
          user: {
            id: `user-${parsed.email}`,
            email: parsed.email,
          },
          session: {
            id: `session-${parsed.email}`,
            userId: `user-${parsed.email}`,
          },
        };
      }

      const authHeaders = toHeaders(headers);
      let signInResult: AuthEmailResult | null = null;

      try {
        signInResult = (await auth.api.signInEmail({
          body: {
            email: parsed.email,
            password: parsed.password,
          },
          headers: authHeaders,
          asResponse: false,
        })) as unknown as AuthEmailResult | null;
      } catch {
        return status(401, { message: 'Invalid email or password' });
      }

      if (!signInResult?.user) {
        return status(401, { message: 'Invalid email or password' });
      }

      captureApiEvent({
        distinctId: signInResult.user.id,
        event: 'user logged in',
        properties: {
          authProvider: 'email_password',
        },
      });

      return {
        user: signInResult.user,
        session: signInResult.session,
      };
    },
    {
      body: t.Object({
        email: t.String({ format: 'email' }),
        password: t.String({ minLength: 8 }),
      }),
    },
  )
  .post(
    '/register',
    async ({ body, headers, status }) => {
      const parsed = signUpSchema.parse(body);
      const normalizedPhone = parsed.phoneNumber
        ? normalizePhoneForStorage(parsed.phoneNumber, parsed.phoneCountry)
        : null;

      if (parsed.phoneNumber && !normalizedPhone) {
        return status(400, { message: 'Phone number is not valid for the selected country' });
      }

      const signUpResult = (await auth.api.signUpEmail({
        body: {
          email: parsed.email,
          password: parsed.password,
          name: parsed.fullName,
        },
        headers: toHeaders(headers),
        asResponse: false,
      })) as unknown as AuthEmailResult | null;

      if (!signUpResult?.user || !signUpResult.session) {
        return status(400, { message: 'Could not create user account' });
      }

      await db
        .update(users)
        .set({
          fullName: parsed.fullName,
          dni: parsed.dni,
          phoneNumber: normalizedPhone?.e164 ?? null,
          phoneNumberVerified: false,
          countryCode: normalizedPhone?.country ?? parsed.phoneCountry,
          updatedAt: new Date(),
        })
        .where(eq(users.id, signUpResult.user.id));

      captureApiEvent({
        distinctId: signUpResult.user.id,
        event: 'user registered',
        properties: {
          authProvider: 'email_password',
          hasPhoneNumber: Boolean(normalizedPhone),
        },
      });

      return {
        user: {
          ...signUpResult.user,
          fullName: parsed.fullName,
          phoneNumber: normalizedPhone?.e164 ?? undefined,
          phoneNumberVerified: false,
          verificationStatus: signUpResult.user.verificationStatus,
        },
        session: signUpResult.session,
      };
    },
    {
      body: t.Object({
        fullName: t.String({ minLength: 2 }),
        email: t.String({ format: 'email' }),
        password: t.String({ minLength: 8 }),
        dni: t.String({ minLength: 7, maxLength: 12 }),
        phoneCountry: t.Optional(t.String({ minLength: 2, maxLength: 2 })),
        phoneNumber: t.Optional(t.String()),
      }),
    },
  )
  .patch(
    '/profile',
    async ({ body, headers, status }) => {
      const session = await auth.api.getSession({ headers: toHeaders(headers) });

      if (!session) {
        return status(401, { message: 'Unauthorized' });
      }

      const parsed = profileUpdateSchema.parse(body);
      const updateData: Partial<typeof users.$inferInsert> = {
        updatedAt: new Date(),
      };

      if (parsed.fullName !== undefined) {
        updateData.fullName = parsed.fullName;
      }

      if (parsed.dni !== undefined) {
        updateData.dni = parsed.dni;
      }

      if (parsed.bio !== undefined) {
        updateData.bio = parsed.bio;
      }

      if (parsed.preferredLanguage !== undefined) {
        updateData.preferredLanguage = parsed.preferredLanguage;
      }

      if (parsed.phoneNumber !== undefined) {
        const trimmedPhone = parsed.phoneNumber.trim();

        if (!trimmedPhone) {
          updateData.phoneNumber = null;
          updateData.phoneNumberVerified = false;
        } else {
          const normalizedPhone = normalizePhoneForStorage(
            trimmedPhone,
            parsed.phoneCountry ?? DEFAULT_PHONE_COUNTRY,
          );

          if (!normalizedPhone) {
            return status(400, { message: 'Phone number is not valid for the selected country' });
          }

          updateData.phoneNumber = normalizedPhone.e164;
          updateData.countryCode = normalizedPhone.country;
          updateData.phoneNumberVerified =
            session.user.phoneNumber === normalizedPhone.e164
              ? Boolean(session.user.phoneNumberVerified)
              : false;
        }
      } else if (parsed.phoneCountry !== undefined) {
        updateData.countryCode = parsed.phoneCountry;
      }

      if (Object.keys(updateData).length <= 1) {
        return status(400, { message: 'No profile updates were provided' });
      }

      const [updatedUser] = await db
        .update(users)
        .set(updateData)
        .where(eq(users.id, session.user.id))
        .returning({
          id: users.id,
          email: users.email,
          fullName: users.fullName,
          phoneNumber: users.phoneNumber,
          phoneNumberVerified: users.phoneNumberVerified,
          verificationStatus: users.verificationStatus,
          preferredLanguage: users.preferredLanguage,
        });

      captureApiEvent({
        distinctId: session.user.id,
        event: 'user profile updated',
        properties: {
          phoneUpdated: parsed.phoneNumber !== undefined,
          dniUpdated: parsed.dni !== undefined,
          fullNameUpdated: parsed.fullName !== undefined,
          languageUpdated: parsed.preferredLanguage !== undefined,
        },
      });

      return {
        user: updatedUser,
      };
    },
    {
      body: t.Object({
        fullName: t.Optional(t.String({ minLength: 2, maxLength: 120 })),
        dni: t.Optional(t.String({ minLength: 7, maxLength: 12 })),
        phoneCountry: t.Optional(t.String({ minLength: 2, maxLength: 2 })),
        phoneNumber: t.Optional(t.String()),
        bio: t.Optional(t.String({ maxLength: 500 })),
        preferredLanguage: t.Optional(t.String()),
      }),
    },
  )
  .post('/refresh', async ({ headers, status }) => {
    const session = await auth.api.getSession({ headers: toHeaders(headers) });
    if (!session) {
      return status(401, { message: 'No active session' });
    }

    captureApiEvent({
      distinctId: session.user.id,
      event: 'token refreshed',
    });

    return {
      user: session.user,
      session: session.session,
    };
  })
  .post('/logout', async ({ headers }) => {
    const session = await auth.api.getSession({ headers: toHeaders(headers) });

    await auth.api.signOut({
      headers: toHeaders(headers),
    });

    captureApiEvent({
      distinctId: session?.user.id ?? 'anonymous',
      event: 'user logged out',
    });

    return { success: true };
  })
  .get(
    '/google',
    async ({ query, headers, status }) => {
      const callbackURL = query.callbackUrl ?? undefined;

      const result = (await auth.api.signInSocial({
        body: {
          provider: 'google',
          callbackURL,
        },
        headers: toHeaders(headers),
        asResponse: false,
      })) as unknown as AuthSocialResult | null;

      if (!result?.url) {
        return status(400, { message: 'Google provider is not configured' });
      }

      return {
        provider: 'google',
        authorizationUrl: result.url,
      };
    },
    {
      query: t.Object({
        callbackUrl: t.Optional(t.String()),
      }),
    },
  )
  .get(
    '/apple',
    async ({ query, headers, status }) => {
      const callbackURL = query.callbackUrl ?? undefined;

      const result = (await auth.api.signInSocial({
        body: {
          provider: 'apple',
          callbackURL,
        },
        headers: toHeaders(headers),
        asResponse: false,
      })) as unknown as AuthSocialResult | null;

      if (!result?.url) {
        return status(400, { message: 'Apple provider is not configured' });
      }

      return {
        provider: 'apple',
        authorizationUrl: result.url,
      };
    },
    {
      query: t.Object({
        callbackUrl: t.Optional(t.String()),
      }),
    },
  )
  .get(
    '/telegram',
    async ({ query, status }) => {
      if (!isTelegramConfigured()) {
        return status(400, { message: 'Telegram provider is not configured' });
      }

      const callbackUrl = query.callbackUrl ?? env.BETTER_AUTH_URL;
      const authorizationUrl = await beginTelegramOidcFlow({ callbackUrl });

      return {
        provider: 'telegram',
        authorizationUrl,
      };
    },
    {
      query: t.Object({
        callbackUrl: t.Optional(t.String()),
      }),
    },
  )
  .get(
    '/telegram/callback',
    async ({ query, status }) => {
      if (!query.code || !query.state) {
        return status(400, { message: 'Missing Telegram authorization code or state' });
      }

      const { profile } = await completeTelegramOidcFlow({
        code: query.code,
        state: query.state,
      });

      return {
        provider: 'telegram',
        profile,
        requiresPhoneVerification: !profile.phoneNumber,
      };
    },
    {
      query: t.Object({
        code: t.Optional(t.String()),
        state: t.Optional(t.String()),
      }),
    },
  )
  .post('/email/send-otp', async ({ headers, status }) => {
    const session = await auth.api.getSession({ headers: toHeaders(headers) });

    if (!session) {
      return status(401, { message: 'Unauthorized' });
    }

    const email = session.user.email?.trim().toLowerCase();

    if (!email) {
      return status(400, { message: 'User account does not have an email address' });
    }

    if (session.user.emailVerified) {
      return {
        success: true,
        alreadyVerified: true,
      };
    }

    try {
      const result = await sendEmailVerificationOtp({
        userId: session.user.id,
        email,
      });

      captureApiEvent({
        distinctId: session.user.id,
        event: 'email verification otp sent',
        properties: {
          provider: result.provider,
        },
      });

      return {
        success: true,
        ...result,
      };
    } catch (error) {
      return toEmailOtpHttpError(status, error);
    }
  })
  .post(
    '/email/verify-otp',
    async ({ body, headers, status }) => {
      const session = await auth.api.getSession({ headers: toHeaders(headers) });

      if (!session) {
        return status(401, { message: 'Unauthorized' });
      }

      const email = session.user.email?.trim().toLowerCase();

      if (!email) {
        return status(400, { message: 'User account does not have an email address' });
      }

      try {
        await verifyEmailVerificationOtp({
          userId: session.user.id,
          email,
          code: body.code,
        });

        captureApiEvent({
          distinctId: session.user.id,
          event: 'email verification otp verified',
          properties: {
            method: 'email_otp',
          },
        });

        return {
          success: true,
          emailVerified: true,
        };
      } catch (error) {
        return toEmailOtpHttpError(status, error);
      }
    },
    {
      body: t.Object({
        code: t.String({ minLength: 4, maxLength: 10 }),
      }),
    },
  )
  .post(
    '/signup/email/send-otp',
    async ({ body, status }) => {
      try {
        const result = sendSignupEmailOtp(body.email);

        return {
          success: true,
          email: result.email,
          devCode: env.NODE_ENV === 'production' ? undefined : result.devCode,
        };
      } catch (error) {
        return status(400, {
          message: error instanceof Error ? error.message : 'Could not send signup email OTP',
        });
      }
    },
    {
      body: t.Object({
        email: t.String({ format: 'email' }),
      }),
    },
  )
  .post(
    '/signup/email/verify-otp',
    async ({ body, status }) => {
      try {
        const result = verifySignupEmailOtp({
          email: body.email,
          code: body.code,
        });

        if (!result) {
          return status(400, { message: 'Invalid or expired verification code' });
        }

        return {
          success: true,
          email: result.email,
          token: result.token,
        };
      } catch (error) {
        return status(400, {
          message: error instanceof Error ? error.message : 'Could not verify signup email OTP',
        });
      }
    },
    {
      body: t.Object({
        email: t.String({ format: 'email' }),
        code: t.String({ minLength: 4, maxLength: 10 }),
      }),
    },
  )
  .post(
    '/signup/email/confirm-verified',
    async ({ body, headers, status }) => {
      const session = await auth.api.getSession({ headers: toHeaders(headers) });

      if (!session) {
        return status(401, { message: 'Unauthorized' });
      }

      try {
        const confirmed = await confirmSignupEmailOtp({
          userId: session.user.id,
          email: body.email,
          token: body.token,
        });

        if (!confirmed) {
          return status(400, { message: 'Invalid or expired email verification token' });
        }

        return {
          success: true,
          email: body.email,
          emailVerified: true,
        };
      } catch (error) {
        return status(400, {
          message:
            error instanceof Error ? error.message : 'Could not confirm signup email verification',
        });
      }
    },
    {
      body: t.Object({
        email: t.String({ format: 'email' }),
        token: t.String({ minLength: 16 }),
      }),
    },
  )
  .get('/phone/countries', () => ({
    countries: PHONE_COUNTRY_OPTIONS,
    defaultCountry: DEFAULT_PHONE_COUNTRY,
  }))
  .post(
    '/phone/send-otp',
    async ({ body, request, status }) => {
      if (!isPhoneOtpConfigured()) {
        return status(400, {
          message: `Phone OTP backend is not configured (${getPhoneOtpBackend()})`,
        });
      }

      const parsed = phoneOtpSendSchema.parse(body);
      const normalizedPhone = normalizePhoneForStorage(parsed.phoneNumber, parsed.phoneCountry);

      if (!normalizedPhone || !validatePhoneNumberE164(normalizedPhone.e164)) {
        return status(400, { message: 'Phone number is not valid for the selected country' });
      }

      if (!isOtpChannel(parsed.channel)) {
        return status(400, { message: 'Unsupported OTP channel' });
      }

      const limiterKey = buildOtpRateLimitKey(getClientIp(request), normalizedPhone.e164);
      const rateLimit = await consumeRateLimit({
        scope: 'auth:phone-send-otp',
        identifier: limiterKey,
        limit: OTP_MAX_SENDS_PER_WINDOW,
        windowMs: OTP_SEND_WINDOW_MS,
      });

      if (!rateLimit.allowed) {
        return status(429, { message: 'Too many OTP attempts, please try again later' });
      }

      const delivery = await sendPhoneOtp(normalizedPhone.e164, parsed.channel);

      captureApiEvent({
        distinctId: normalizedPhone.e164,
        event: 'phone otp sent',
        properties: {
          backend: delivery.backend,
          requestedChannel: parsed.channel,
          channelUsed: delivery.channelUsed,
        },
      });

      return {
        success: true,
        backend: delivery.backend,
        channel: delivery.channelUsed,
        devCode: env.NODE_ENV === 'production' ? undefined : delivery.devCode,
      };
    },
    {
      body: t.Object({
        phoneCountry: t.Optional(t.String({ minLength: 2, maxLength: 2 })),
        phoneNumber: t.String(),
        channel: t.Union([t.Literal('sms'), t.Literal('whatsapp')]),
      }),
    },
  )
  .post(
    '/phone/verify',
    async ({ body, headers, status }) => {
      if (!isPhoneOtpConfigured()) {
        return status(400, {
          message: `Phone OTP backend is not configured (${getPhoneOtpBackend()})`,
        });
      }

      const parsed = phoneOtpVerifySchema.parse(body);

      if (!validatePhoneNumberE164(parsed.phoneNumber)) {
        return status(400, { message: 'Phone number must be in E.164 format' });
      }

      const verification = await verifyPhoneOtp(parsed.phoneNumber, parsed.code);

      if (!verification.approved) {
        return status(400, { message: 'Invalid or expired verification code' });
      }

      captureApiEvent({
        distinctId: parsed.phoneNumber,
        event: 'phone otp verified',
        properties: {
          backend: verification.backend,
        },
      });

      const session = await auth.api.getSession({ headers: toHeaders(headers) });

      if (session?.user?.id) {
        await db
          .update(users)
          .set({
            phoneNumber: parsed.phoneNumber,
            phoneNumberVerified: true,
            verificationStatus: sql`CASE
              WHEN ${users.verificationStatus} IN ('unverified', 'email_verified')
                THEN 'phone_verified'::verification_status
              ELSE ${users.verificationStatus}
            END`,
            updatedAt: new Date(),
          })
          .where(eq(users.id, session.user.id));
      }

      return {
        success: true,
        phoneNumberVerified: true,
        backend: verification.backend,
      };
    },
    {
      body: t.Object({
        phoneNumber: t.String(),
        code: t.String({ minLength: 4, maxLength: 10 }),
      }),
    },
  );
