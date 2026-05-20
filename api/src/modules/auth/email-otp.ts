import { createHash, randomInt, timingSafeEqual } from 'node:crypto';

import { and, desc, eq, isNull } from 'drizzle-orm';

import { env } from '../../config/env';
import { emailOtpVerifications, users } from '../../db/schema';
import { db } from '../../lib/db';
import { resolveAuthFromEmail, sendAuthEmail } from './email';

export type EmailOtpPurpose = 'signup_verification';

type OtpProvider = 'resend' | 'console';

type EmailOtpRecord = {
  id: string;
  attemptCount: number;
  maxAttempts: number;
  deliveryStatus: 'pending' | 'sent' | 'failed' | 'skipped';
  expiresAt: Date;
  sentAt: Date;
};

const OTP_SUBJECT = 'Verify your Car account';

export class EmailOtpError extends Error {
  constructor(
    public readonly code:
      | 'EMAIL_OTP_COOLDOWN_ACTIVE'
      | 'EMAIL_OTP_INVALID_CODE'
      | 'EMAIL_OTP_EXPIRED'
      | 'EMAIL_OTP_MAX_ATTEMPTS_EXCEEDED'
      | 'EMAIL_OTP_DELIVERY_FAILED'
      | 'EMAIL_OTP_EMAIL_MISMATCH'
      | 'EMAIL_OTP_USER_NOT_FOUND',
    message: string,
    public readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = 'EmailOtpError';
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function hashOtp(code: string): string {
  return createHash('sha256').update(`${env.BETTER_AUTH_SECRET}:${code}`).digest('hex');
}

function compareOtpHash(actualHash: string, expectedHash: string): boolean {
  const actualBuffer = Buffer.from(actualHash, 'utf8');
  const expectedBuffer = Buffer.from(expectedHash, 'utf8');

  if (actualBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(actualBuffer, expectedBuffer);
}

function generateOtp(length: number): string {
  let code = '';

  for (let i = 0; i < length; i += 1) {
    code += randomInt(0, 10).toString();
  }

  return code;
}

function resolveOtpProvider(): OtpProvider {
  if (env.EMAIL_OTP_PROVIDER === 'resend' && env.RESEND_API_KEY && resolveAuthFromEmail()) {
    return 'resend';
  }

  return 'console';
}

function buildOtpEmailHtml(code: string, expiresInMinutes: number): string {
  return [
    '<!doctype html>',
    '<html lang="en">',
    '  <head>',
    '    <meta charset="utf-8" />',
    '    <meta name="viewport" content="width=device-width, initial-scale=1" />',
    '    <title>Email verification code</title>',
    '  </head>',
    '  <body style="margin:0;padding:0;background:#f4f6f8;font-family:Arial,Helvetica,sans-serif;">',
    '    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 0;">',
    '      <tr>',
    '        <td align="center">',
    '          <table role="presentation" width="560" cellspacing="0" cellpadding="0" style="background:#ffffff;border-radius:12px;padding:24px;">',
    '            <tr><td style="font-size:22px;font-weight:700;color:#101828;padding-bottom:12px;">Verify your email</td></tr>',
    `            <tr><td style="font-size:15px;line-height:1.6;color:#344054;padding-bottom:12px;">Use this verification code to finish creating your Car account. The code expires in ${expiresInMinutes} minutes.</td></tr>`,
    `            <tr><td style="font-size:28px;font-weight:700;letter-spacing:4px;color:#101828;padding:16px 0;">${code}</td></tr>`,
    '            <tr><td style="font-size:13px;line-height:1.6;color:#667085;">If you did not request this code, you can ignore this email.</td></tr>',
    '          </table>',
    '        </td>',
    '      </tr>',
    '    </table>',
    '  </body>',
    '</html>',
  ].join('');
}

async function getLatestPendingOtp(params: {
  userId: string;
  email: string;
  purpose: EmailOtpPurpose;
}): Promise<EmailOtpRecord | null> {
  const [row] = await db
    .select({
      id: emailOtpVerifications.id,
      attemptCount: emailOtpVerifications.attemptCount,
      maxAttempts: emailOtpVerifications.maxAttempts,
      deliveryStatus: emailOtpVerifications.deliveryStatus,
      expiresAt: emailOtpVerifications.expiresAt,
      sentAt: emailOtpVerifications.sentAt,
    })
    .from(emailOtpVerifications)
    .where(
      and(
        eq(emailOtpVerifications.userId, params.userId),
        eq(emailOtpVerifications.email, params.email),
        eq(emailOtpVerifications.purpose, params.purpose),
        isNull(emailOtpVerifications.verifiedAt),
      ),
    )
    .orderBy(desc(emailOtpVerifications.createdAt))
    .limit(1);

  return row ?? null;
}

export async function sendEmailVerificationOtp(params: {
  userId: string;
  email: string;
  purpose?: EmailOtpPurpose;
}): Promise<{
  delivered: boolean;
  provider: OtpProvider;
  expiresAt: string;
  retryAfterSeconds: number;
  devCode?: string;
}> {
  const now = new Date();
  const purpose = params.purpose ?? 'signup_verification';
  const email = normalizeEmail(params.email);

  const latestPending = await getLatestPendingOtp({
    userId: params.userId,
    email,
    purpose,
  });

  if (
    latestPending &&
    latestPending.deliveryStatus !== 'failed' &&
    latestPending.expiresAt.getTime() > now.getTime()
  ) {
    const elapsedSeconds = Math.floor((now.getTime() - latestPending.sentAt.getTime()) / 1000);
    const cooldownRemaining = env.EMAIL_OTP_RESEND_COOLDOWN_SECONDS - elapsedSeconds;

    if (cooldownRemaining > 0) {
      throw new EmailOtpError(
        'EMAIL_OTP_COOLDOWN_ACTIVE',
        'Verification code was sent recently. Please wait before requesting another code.',
        cooldownRemaining,
      );
    }
  }

  const code = generateOtp(env.EMAIL_OTP_LENGTH);
  const hashedCode = hashOtp(code);
  const expiresAt = new Date(now.getTime() + env.EMAIL_OTP_TTL_SECONDS * 1000);

  const provider = resolveOtpProvider();
  let delivered = false;
  let providerMessageId: string | null = null;
  let providerError: string | null = null;
  let deliveryStatus: 'pending' | 'sent' | 'failed' | 'skipped' = 'pending';
  let devCode: string | undefined;

  if (provider === 'resend' && env.RESEND_API_KEY && resolveAuthFromEmail()) {
    try {
      const selectedProvider = await sendAuthEmail({
        to: email,
        subject: OTP_SUBJECT,
        html: buildOtpEmailHtml(code, Math.ceil(env.EMAIL_OTP_TTL_SECONDS / 60)),
        text: `Your Car verification code is ${code}. It expires in ${Math.ceil(env.EMAIL_OTP_TTL_SECONDS / 60)} minutes.`,
        tags: [
          {
            name: 'event_key',
            value: 'auth.email_verification_otp',
          },
        ],
      });

      delivered = true;
      providerMessageId = null;
      deliveryStatus = 'sent';
      if (selectedProvider !== 'resend') {
        deliveryStatus = 'skipped';
      }
    } catch (error) {
      providerError = error instanceof Error ? error.message : 'Unknown email delivery failure';
      deliveryStatus = 'failed';
    }
  } else {
    // Local fallback keeps onboarding unblocked before live sender setup.
    console.log(`[dev otp] Email OTP for ${email}: ${code}`);
    devCode = env.NODE_ENV === 'production' ? undefined : code;
    delivered = true;
    deliveryStatus = 'skipped';
  }

  await db.insert(emailOtpVerifications).values({
    userId: params.userId,
    email,
    purpose,
    otpHash: hashedCode,
    attemptCount: 0,
    maxAttempts: env.EMAIL_OTP_MAX_ATTEMPTS,
    expiresAt,
    sentAt: now,
    provider: 'resend',
    deliveryStatus,
    providerMessageId,
    providerError,
    createdAt: now,
    updatedAt: now,
  });

  if (!delivered) {
    throw new EmailOtpError(
      'EMAIL_OTP_DELIVERY_FAILED',
      'We could not deliver your verification code. Please try again.',
    );
  }

  return {
    delivered,
    provider,
    expiresAt: expiresAt.toISOString(),
    retryAfterSeconds: env.EMAIL_OTP_RESEND_COOLDOWN_SECONDS,
    devCode,
  };
}

export async function verifyEmailVerificationOtp(params: {
  userId: string;
  email: string;
  code: string;
  purpose?: EmailOtpPurpose;
}): Promise<{ verified: true }> {
  const now = new Date();
  const purpose = params.purpose ?? 'signup_verification';
  const email = normalizeEmail(params.email);

  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      verificationStatus: users.verificationStatus,
    })
    .from(users)
    .where(eq(users.id, params.userId))
    .limit(1);

  if (!user) {
    throw new EmailOtpError(
      'EMAIL_OTP_USER_NOT_FOUND',
      'User not found for verification code flow.',
    );
  }

  if (normalizeEmail(user.email) !== email) {
    throw new EmailOtpError(
      'EMAIL_OTP_EMAIL_MISMATCH',
      'The verification code does not belong to this account email.',
    );
  }

  const [latestPending] = await db
    .select({
      id: emailOtpVerifications.id,
      otpHash: emailOtpVerifications.otpHash,
      attemptCount: emailOtpVerifications.attemptCount,
      maxAttempts: emailOtpVerifications.maxAttempts,
      expiresAt: emailOtpVerifications.expiresAt,
    })
    .from(emailOtpVerifications)
    .where(
      and(
        eq(emailOtpVerifications.userId, params.userId),
        eq(emailOtpVerifications.email, email),
        eq(emailOtpVerifications.purpose, purpose),
        isNull(emailOtpVerifications.verifiedAt),
      ),
    )
    .orderBy(desc(emailOtpVerifications.createdAt))
    .limit(1);

  if (!latestPending) {
    throw new EmailOtpError('EMAIL_OTP_INVALID_CODE', 'Verification code is invalid.');
  }

  if (latestPending.expiresAt.getTime() <= now.getTime()) {
    throw new EmailOtpError('EMAIL_OTP_EXPIRED', 'Verification code expired.');
  }

  if (latestPending.attemptCount >= latestPending.maxAttempts) {
    throw new EmailOtpError(
      'EMAIL_OTP_MAX_ATTEMPTS_EXCEEDED',
      'Maximum verification attempts reached. Request a new code.',
    );
  }

  const candidateHash = hashOtp(params.code.trim());
  const matches = compareOtpHash(candidateHash, latestPending.otpHash);

  if (!matches) {
    const updatedAttempts = latestPending.attemptCount + 1;

    await db
      .update(emailOtpVerifications)
      .set({
        attemptCount: updatedAttempts,
        updatedAt: now,
      })
      .where(eq(emailOtpVerifications.id, latestPending.id));

    if (updatedAttempts >= latestPending.maxAttempts) {
      throw new EmailOtpError(
        'EMAIL_OTP_MAX_ATTEMPTS_EXCEEDED',
        'Maximum verification attempts reached. Request a new code.',
      );
    }

    throw new EmailOtpError('EMAIL_OTP_INVALID_CODE', 'Verification code is invalid.');
  }

  await db
    .update(emailOtpVerifications)
    .set({
      attemptCount: latestPending.attemptCount + 1,
      verifiedAt: now,
      updatedAt: now,
    })
    .where(eq(emailOtpVerifications.id, latestPending.id));

  await db
    .update(users)
    .set({
      emailVerified: true,
      verificationStatus:
        user.verificationStatus === 'unverified' ? 'email_verified' : user.verificationStatus,
      updatedAt: now,
    })
    .where(eq(users.id, params.userId));

  return { verified: true };
}
