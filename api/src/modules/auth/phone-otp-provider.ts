import { env } from '../../config/env';
import {
  isBetterAuthPhoneOtpConfigured,
  sendPhoneOtpViaBetterAuth,
  verifyPhoneOtpViaBetterAuth,
} from './better-auth';
import {
  isConsolePhoneOtpConfigured,
  sendConsolePhoneOtp,
  verifyConsolePhoneOtp,
} from './console-phone-otp';
import {
  isTwilioVerifyConfigured,
  type OtpChannel,
  sendTwilioOtp,
  verifyTwilioOtp,
} from './twilio-verify';

export type PhoneOtpBackend = 'twilio_verify' | 'better_auth' | 'console';

const DEFAULT_PHONE_OTP_BACKEND: PhoneOtpBackend = 'twilio_verify';

function resolvePhoneOtpBackend(): PhoneOtpBackend {
  const raw = (env.PHONE_OTP_BACKEND ?? '').trim().toLowerCase();

  if (raw === 'twilio_verify' || raw === 'better_auth' || raw === 'console') {
    if (raw === 'console' && env.NODE_ENV === 'production') {
      return DEFAULT_PHONE_OTP_BACKEND;
    }

    return raw;
  }

  if (!env.PHONE_OTP_BACKEND_CONFIGURED && env.NODE_ENV === 'development') {
    return 'console';
  }

  return DEFAULT_PHONE_OTP_BACKEND;
}

function isBackendConfigured(backend: PhoneOtpBackend): boolean {
  if (backend === 'better_auth') {
    return isBetterAuthPhoneOtpConfigured();
  }

  if (backend === 'console') {
    return isConsolePhoneOtpConfigured();
  }

  return isTwilioVerifyConfigured();
}

function resolveUsablePhoneOtpBackend(): PhoneOtpBackend {
  const backend = resolvePhoneOtpBackend();

  if (isBackendConfigured(backend)) {
    return backend;
  }

  if (env.NODE_ENV !== 'production' && isConsolePhoneOtpConfigured()) {
    console.warn(
      `[dev otp] Phone OTP backend "${backend}" is not configured. Falling back to console OTP.`,
    );
    return 'console';
  }

  return backend;
}

export function getPhoneOtpBackend(): PhoneOtpBackend {
  return resolveUsablePhoneOtpBackend();
}

export function isPhoneOtpConfigured(): boolean {
  return isBackendConfigured(resolveUsablePhoneOtpBackend());
}

export async function sendPhoneOtp(
  phoneNumber: string,
  channel: OtpChannel,
): Promise<{ backend: PhoneOtpBackend; channelUsed: OtpChannel; devCode?: string }> {
  const backend = resolveUsablePhoneOtpBackend();

  if (backend === 'better_auth') {
    await sendPhoneOtpViaBetterAuth(phoneNumber);
    return {
      backend,
      channelUsed: env.TWILIO_VERIFY_DEFAULT_CHANNEL,
    };
  }

  if (backend === 'console') {
    const result = sendConsolePhoneOtp({ phoneNumber, channel });

    return {
      backend,
      channelUsed: channel,
      devCode: result.code,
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
  const backend = resolveUsablePhoneOtpBackend();

  if (backend === 'better_auth') {
    return {
      backend,
      approved: await verifyPhoneOtpViaBetterAuth(phoneNumber, code),
    };
  }

  if (backend === 'console') {
    return {
      backend,
      approved: verifyConsolePhoneOtp({ phoneNumber, code }),
    };
  }

  return {
    backend,
    approved: await verifyTwilioOtp({ phoneNumber, code }),
  };
}
