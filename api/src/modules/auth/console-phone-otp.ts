import { randomInt } from 'node:crypto';

import { env } from '../../config/env';
import type { OtpChannel } from './twilio-verify';

type ConsolePhoneOtpRecord = {
  code: string;
  expiresAt: number;
  channel: OtpChannel;
};

const consolePhoneOtps = new Map<string, ConsolePhoneOtpRecord>();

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

export function isConsolePhoneOtpConfigured(): boolean {
  return env.NODE_ENV !== 'production';
}

export function sendConsolePhoneOtp({
  phoneNumber,
  channel,
}: {
  phoneNumber: string;
  channel: OtpChannel;
}): { code: string } {
  const code = generateOtp(getOtpLength());
  const expiresAt = Date.now() + env.EMAIL_OTP_TTL_SECONDS * 1000;

  consolePhoneOtps.set(phoneNumber, {
    code,
    expiresAt,
    channel,
  });

  console.log(`[dev otp] Phone OTP for ${phoneNumber} via ${channel}: ${code}`);

  return { code };
}

export function verifyConsolePhoneOtp({
  phoneNumber,
  code,
}: {
  phoneNumber: string;
  code: string;
}): boolean {
  const record = consolePhoneOtps.get(phoneNumber);

  if (!record || record.expiresAt <= Date.now()) {
    consolePhoneOtps.delete(phoneNumber);
    return false;
  }

  const approved = record.code === code.trim();

  if (approved) {
    consolePhoneOtps.delete(phoneNumber);
  }

  return approved;
}
