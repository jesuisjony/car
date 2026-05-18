import { env } from '../../config/env';
import {
  isBetterAuthPhoneOtpConfigured,
  sendPhoneOtpViaBetterAuth,
  verifyPhoneOtpViaBetterAuth,
} from './better-auth';
import {
  isTwilioVerifyConfigured,
  type OtpChannel,
  sendTwilioOtp,
  verifyTwilioOtp,
} from './twilio-verify';

export type PhoneOtpBackend = 'twilio_verify' | 'better_auth';

const DEFAULT_PHONE_OTP_BACKEND: PhoneOtpBackend = 'twilio_verify';

function resolvePhoneOtpBackend(): PhoneOtpBackend {
  const raw = (env.PHONE_OTP_BACKEND ?? '').trim().toLowerCase();

  if (raw === 'twilio_verify' || raw === 'better_auth') {
    return raw;
  }

  return DEFAULT_PHONE_OTP_BACKEND;
}

export function getPhoneOtpBackend(): PhoneOtpBackend {
  return resolvePhoneOtpBackend();
}

export function isPhoneOtpConfigured(): boolean {
  const backend = resolvePhoneOtpBackend();

  if (backend === 'better_auth') {
    return isBetterAuthPhoneOtpConfigured();
  }

  return isTwilioVerifyConfigured();
}

export async function sendPhoneOtp(
  phoneNumber: string,
  channel: OtpChannel,
): Promise<{ backend: PhoneOtpBackend; channelUsed: OtpChannel }> {
  const backend = resolvePhoneOtpBackend();

  if (backend === 'better_auth') {
    await sendPhoneOtpViaBetterAuth(phoneNumber);
    return {
      backend,
      channelUsed: env.TWILIO_VERIFY_DEFAULT_CHANNEL,
    };
  }

  await sendTwilioOtp({ phoneNumber, channel });
  return {
    backend,
    channelUsed: channel,
  };
}

export async function verifyPhoneOtp(
  phoneNumber: string,
  code: string,
): Promise<{ backend: PhoneOtpBackend; approved: boolean }> {
  const backend = resolvePhoneOtpBackend();

  if (backend === 'better_auth') {
    return {
      backend,
      approved: await verifyPhoneOtpViaBetterAuth(phoneNumber, code),
    };
  }

  return {
    backend,
    approved: await verifyTwilioOtp({ phoneNumber, code }),
  };
}
