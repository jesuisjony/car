import { randomBytes, randomInt } from 'node:crypto';

import { eq } from 'drizzle-orm';

import { env } from '../../config/env';
import { users } from '../../db/schema';
import { db } from '../../lib/db';

type SignupEmailOtpRecord = {
  code: string;
  expiresAt: number;
};

type SignupEmailTokenRecord = {
  email: string;
  expiresAt: number;
};

const signupEmailOtps = new Map<string, SignupEmailOtpRecord>();
const signupEmailTokens = new Map<string, SignupEmailTokenRecord>();

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function generateOtp(length: number): string {
  let code = '';

  for (let i = 0; i < length; i += 1) {
    code += randomInt(0, 10).toString();
  }

  return code;
}

function getOtpLength(): number {
  return Math.min(Math.max(env.EMAIL_OTP_LENGTH, 4), 8);
}

function assertSignupEmailOtpEnabled(): void {
  if (env.NODE_ENV === 'production') {
    throw new Error('Pre-signup email OTP is only enabled for development.');
  }
}

export function sendSignupEmailOtp(emailInput: string): { email: string; devCode?: string } {
  assertSignupEmailOtpEnabled();

  const email = normalizeEmail(emailInput);
  const code = generateOtp(getOtpLength());
  const expiresAt = Date.now() + env.EMAIL_OTP_TTL_SECONDS * 1000;

  signupEmailOtps.set(email, {
    code,
    expiresAt,
  });

  console.log(`[dev otp] Signup email OTP for ${email}: ${code}`);

  return {
    email,
    devCode: code,
  };
}

export function verifySignupEmailOtp({
  email: emailInput,
  code,
}: {
  email: string;
  code: string;
}): { email: string; token: string } | null {
  assertSignupEmailOtpEnabled();

  const email = normalizeEmail(emailInput);
  const record = signupEmailOtps.get(email);

  if (!record || record.expiresAt <= Date.now() || record.code !== code.trim()) {
    if (record?.expiresAt && record.expiresAt <= Date.now()) {
      signupEmailOtps.delete(email);
    }

    return null;
  }

  signupEmailOtps.delete(email);

  const token = randomBytes(24).toString('base64url');
  signupEmailTokens.set(token, {
    email,
    expiresAt: Date.now() + env.EMAIL_OTP_TTL_SECONDS * 1000,
  });

  return {
    email,
    token,
  };
}

export async function confirmSignupEmailOtp({
  userId,
  email: emailInput,
  token,
}: {
  userId: string;
  email: string;
  token: string;
}): Promise<boolean> {
  assertSignupEmailOtpEnabled();

  const email = normalizeEmail(emailInput);
  const record = signupEmailTokens.get(token);

  if (!record || record.expiresAt <= Date.now() || record.email !== email) {
    signupEmailTokens.delete(token);
    return false;
  }

  signupEmailTokens.delete(token);

  const [user] = await db
    .select({
      verificationStatus: users.verificationStatus,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  await db
    .update(users)
    .set({
      email,
      emailVerified: true,
      verificationStatus:
        user?.verificationStatus === 'unverified' ? 'email_verified' : user?.verificationStatus,
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId));

  return true;
}
