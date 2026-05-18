import { env } from '../../config/env';
import { ResendEmailProvider } from '../notifications/email-provider';

export type AuthEmailTag = {
  name: string;
  value: string;
};

type SendAuthEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
  tags?: AuthEmailTag[];
};

export function isResendAuthEmailConfigured(): boolean {
  return Boolean(env.RESEND_API_KEY && resolveAuthFromEmail());
}

export function resolveAuthFromEmail(): string | null {
  return env.RESEND_FROM_EMAIL ?? env.EMAIL_OTP_FROM ?? null;
}

export async function sendAuthEmail(input: SendAuthEmailInput): Promise<'resend' | 'console'> {
  const from = resolveAuthFromEmail();

  if (env.EMAIL_OTP_PROVIDER === 'resend' && env.RESEND_API_KEY && from) {
    const resendProvider = new ResendEmailProvider(env.RESEND_API_KEY);

    await resendProvider.send({
      to: input.to,
      from,
      subject: input.subject,
      html: input.html,
      text: input.text,
      tags: input.tags,
    });

    return 'resend';
  }

  console.log(`[auth-email:${input.subject}] to=${input.to}\n${input.text}`);

  return 'console';
}

export function buildVerificationEmail(params: {
  url: string;
  userEmail: string;
  userName?: string | null;
}): { subject: string; html: string; text: string } {
  const greeting = params.userName ? `Hi ${params.userName},` : 'Hi,';

  return {
    subject: 'Verify your Car account',
    html: [
      '<!doctype html>',
      '<html lang="en">',
      '  <body style="margin:0;padding:24px;background:#f4f6f8;font-family:Arial,Helvetica,sans-serif;">',
      '    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">',
      '      <tr>',
      '        <td align="center">',
      '          <table role="presentation" width="560" cellspacing="0" cellpadding="0" style="background:#ffffff;border-radius:12px;padding:24px;">',
      `            <tr><td style="font-size:16px;line-height:1.6;color:#101828;padding-bottom:12px;">${greeting}</td></tr>`,
      '            <tr><td style="font-size:24px;font-weight:700;color:#101828;padding-bottom:12px;">Verify your email</td></tr>',
      '            <tr><td style="font-size:15px;line-height:1.6;color:#344054;padding-bottom:20px;">Confirm your email address to keep setting up your Car account.</td></tr>',
      `            <tr><td style="padding-bottom:24px;"><a href="${params.url}" style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:700;">Verify email</a></td></tr>`,
      `            <tr><td style="font-size:13px;line-height:1.6;color:#667085;">If the button does not work, copy and paste this link into your browser:<br />${params.url}</td></tr>`,
      '          </table>',
      '        </td>',
      '      </tr>',
      '    </table>',
      '  </body>',
      '</html>',
    ].join(''),
    text: `${greeting}\n\nVerify your email for Car by opening this link:\n${params.url}`,
  };
}

export function buildResetPasswordEmail(params: {
  url: string;
  userEmail: string;
  userName?: string | null;
}): { subject: string; html: string; text: string } {
  const greeting = params.userName ? `Hi ${params.userName},` : 'Hi,';

  return {
    subject: 'Reset your Car password',
    html: [
      '<!doctype html>',
      '<html lang="en">',
      '  <body style="margin:0;padding:24px;background:#f4f6f8;font-family:Arial,Helvetica,sans-serif;">',
      '    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">',
      '      <tr>',
      '        <td align="center">',
      '          <table role="presentation" width="560" cellspacing="0" cellpadding="0" style="background:#ffffff;border-radius:12px;padding:24px;">',
      `            <tr><td style="font-size:16px;line-height:1.6;color:#101828;padding-bottom:12px;">${greeting}</td></tr>`,
      '            <tr><td style="font-size:24px;font-weight:700;color:#101828;padding-bottom:12px;">Reset your password</td></tr>',
      '            <tr><td style="font-size:15px;line-height:1.6;color:#344054;padding-bottom:20px;">Use the link below to create a new password for your Car account.</td></tr>',
      `            <tr><td style="padding-bottom:24px;"><a href="${params.url}" style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:700;">Reset password</a></td></tr>`,
      `            <tr><td style="font-size:13px;line-height:1.6;color:#667085;">If the button does not work, copy and paste this link into your browser:<br />${params.url}</td></tr>`,
      '          </table>',
      '        </td>',
      '      </tr>',
      '    </table>',
      '  </body>',
      '</html>',
    ].join(''),
    text: `${greeting}\n\nReset your Car password by opening this link:\n${params.url}`,
  };
}
