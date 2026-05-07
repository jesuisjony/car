import twilio from 'twilio';

import { env } from '../../config/env';
import { isValidE164Phone } from '../../lib/phone';

export type OtpChannel = 'sms' | 'whatsapp';

type SendOtpInput = {
  phoneNumber: string;
  channel: OtpChannel;
};

type VerifyOtpInput = {
  phoneNumber: string;
  code: string;
};

const twilioClient =
  env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN
    ? twilio(env.TWILIO_ACCOUNT_SID, env.TWILIO_AUTH_TOKEN)
    : null;

export function isTwilioVerifyConfigured(): boolean {
  return Boolean(twilioClient && env.TWILIO_VERIFY_SERVICE_SID);
}

export function validatePhoneNumberE164(phoneNumber: string): boolean {
  return isValidE164Phone(phoneNumber);
}

function assertTwilioVerifyConfigured(): void {
  if (!isTwilioVerifyConfigured()) {
    throw new Error('Twilio Verify is not configured');
  }
}

export async function sendTwilioOtp({ phoneNumber, channel }: SendOtpInput): Promise<void> {
  assertTwilioVerifyConfigured();

  await twilioClient!.verify.v2
    .services(env.TWILIO_VERIFY_SERVICE_SID!)
    .verifications.create({
      to: phoneNumber,
      channel
    });
}

export async function verifyTwilioOtp({ phoneNumber, code }: VerifyOtpInput): Promise<boolean> {
  assertTwilioVerifyConfigured();

  const verificationCheck = await twilioClient!.verify.v2
    .services(env.TWILIO_VERIFY_SERVICE_SID!)
    .verificationChecks.create({
      to: phoneNumber,
      code
    });

  return verificationCheck.status === 'approved';
}
