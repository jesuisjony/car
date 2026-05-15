import { randomInt } from 'node:crypto';

export type EmailOtpProvider = 'console' | 'resend';

export function generateEmailOtp(length = 6): string {
  let otp = '';
  for (let i = 0; i < length; i += 1) {
    otp += randomInt(0, 10).toString();
  }
  return otp;
}

export async function sendEmailOtp(params: {
  email: string;
  otp: string;
  from: string;
  provider?: EmailOtpProvider;
  resendApiKey?: string;
  subject?: string;
}): Promise<{ delivered: boolean; provider: EmailOtpProvider; messageId?: string }> {
  const selectedProvider: EmailOtpProvider =
    params.provider ?? (params.resendApiKey ? 'resend' : 'console');

  if (selectedProvider === 'resend') {
    if (!params.resendApiKey) {
      return { delivered: false, provider: 'resend' };
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: params.from,
        to: [params.email],
        subject: params.subject ?? 'Your verification code',
        html: `<p>Your verification code is <strong>${params.otp}</strong>.</p>`,
      }),
    });

    if (!response.ok) {
      return { delivered: false, provider: 'resend' };
    }

    const data = (await response.json()) as { id?: string };
    return {
      delivered: true,
      provider: 'resend',
      messageId: data.id,
    };
  }

  console.log(`OTP for ${params.email}: ${params.otp} (from ${params.from})`);
  return { delivered: true, provider: 'console' };
}
