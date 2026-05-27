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

type AuthEmailLanguage = 'es-AR' | 'en-US' | 'pt-BR' | 'ru';

type AuthEmailCopy = {
  htmlLang: string;
  greeting: {
    named: string;
    anonymous: string;
  };
  verification: {
    subject: string;
    heading: string;
    body: string;
    button: string;
    fallback: string;
    text: string;
  };
  resetPassword: {
    subject: string;
    heading: string;
    body: string;
    button: string;
    fallback: string;
    text: string;
  };
};

const authEmailCopy: Record<AuthEmailLanguage, AuthEmailCopy> = {
  'es-AR': {
    htmlLang: 'es',
    greeting: { named: 'Hola {{name}},', anonymous: 'Hola,' },
    verification: {
      subject: 'Verificá tu cuenta de Car',
      heading: 'Verificá tu email',
      body: 'Confirmá tu dirección de email para seguir configurando tu cuenta de Car.',
      button: 'Verificar email',
      fallback: 'Si el botón no funciona, copiá y pegá este enlace en tu navegador:',
      text: 'Verificá tu email de Car abriendo este enlace:',
    },
    resetPassword: {
      subject: 'Restablecé tu contraseña de Car',
      heading: 'Restablecé tu contraseña',
      body: 'Usá el enlace para crear una nueva contraseña para tu cuenta de Car.',
      button: 'Restablecer contraseña',
      fallback: 'Si el botón no funciona, copiá y pegá este enlace en tu navegador:',
      text: 'Restablecé tu contraseña de Car abriendo este enlace:',
    },
  },
  'en-US': {
    htmlLang: 'en',
    greeting: { named: 'Hi {{name}},', anonymous: 'Hi,' },
    verification: {
      subject: 'Verify your Car account',
      heading: 'Verify your email',
      body: 'Confirm your email address to keep setting up your Car account.',
      button: 'Verify email',
      fallback: 'If the button does not work, copy and paste this link into your browser:',
      text: 'Verify your email for Car by opening this link:',
    },
    resetPassword: {
      subject: 'Reset your Car password',
      heading: 'Reset your password',
      body: 'Use the link below to create a new password for your Car account.',
      button: 'Reset password',
      fallback: 'If the button does not work, copy and paste this link into your browser:',
      text: 'Reset your Car password by opening this link:',
    },
  },
  'pt-BR': {
    htmlLang: 'pt-BR',
    greeting: { named: 'Olá {{name}},', anonymous: 'Olá,' },
    verification: {
      subject: 'Verifique sua conta Car',
      heading: 'Verifique seu email',
      body: 'Confirme seu endereço de email para continuar configurando sua conta Car.',
      button: 'Verificar email',
      fallback: 'Se o botão não funcionar, copie e cole este link no navegador:',
      text: 'Verifique seu email da Car abrindo este link:',
    },
    resetPassword: {
      subject: 'Redefina sua senha da Car',
      heading: 'Redefina sua senha',
      body: 'Use o link abaixo para criar uma nova senha para sua conta Car.',
      button: 'Redefinir senha',
      fallback: 'Se o botão não funcionar, copie e cole este link no navegador:',
      text: 'Redefina sua senha da Car abrindo este link:',
    },
  },
  ru: {
    htmlLang: 'ru',
    greeting: { named: 'Здравствуйте, {{name}}!', anonymous: 'Здравствуйте!' },
    verification: {
      subject: 'Подтвердите аккаунт Car',
      heading: 'Подтвердите email',
      body: 'Подтвердите адрес email, чтобы продолжить настройку аккаунта Car.',
      button: 'Подтвердить email',
      fallback: 'Если кнопка не работает, скопируйте и вставьте эту ссылку в браузер:',
      text: 'Подтвердите email для Car, открыв эту ссылку:',
    },
    resetPassword: {
      subject: 'Сбросьте пароль Car',
      heading: 'Сброс пароля',
      body: 'Используйте ссылку ниже, чтобы создать новый пароль для аккаунта Car.',
      button: 'Сбросить пароль',
      fallback: 'Если кнопка не работает, скопируйте и вставьте эту ссылку в браузер:',
      text: 'Сбросьте пароль Car, открыв эту ссылку:',
    },
  },
};

function resolveAuthEmailLanguage(language?: string): AuthEmailLanguage {
  if (language === 'en-US' || language === 'pt-BR' || language === 'ru') {
    return language;
  }

  return 'es-AR';
}

function buildGreeting(copy: AuthEmailCopy, userName?: string | null): string {
  return userName ? copy.greeting.named.replace('{{name}}', userName) : copy.greeting.anonymous;
}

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
  language?: string;
}): { subject: string; html: string; text: string } {
  const copy = authEmailCopy[resolveAuthEmailLanguage(params.language)];
  const greeting = buildGreeting(copy, params.userName);
  const verification = copy.verification;

  return {
    subject: verification.subject,
    html: [
      '<!doctype html>',
      `<html lang="${copy.htmlLang}">`,
      '  <body style="margin:0;padding:24px;background:#f4f6f8;font-family:Arial,Helvetica,sans-serif;">',
      '    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">',
      '      <tr>',
      '        <td align="center">',
      '          <table role="presentation" width="560" cellspacing="0" cellpadding="0" style="background:#ffffff;border-radius:12px;padding:24px;">',
      `            <tr><td style="font-size:16px;line-height:1.6;color:#101828;padding-bottom:12px;">${greeting}</td></tr>`,
      `            <tr><td style="font-size:24px;font-weight:700;color:#101828;padding-bottom:12px;">${verification.heading}</td></tr>`,
      `            <tr><td style="font-size:15px;line-height:1.6;color:#344054;padding-bottom:20px;">${verification.body}</td></tr>`,
      `            <tr><td style="padding-bottom:24px;"><a href="${params.url}" style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:700;">${verification.button}</a></td></tr>`,
      `            <tr><td style="font-size:13px;line-height:1.6;color:#667085;">${verification.fallback}<br />${params.url}</td></tr>`,
      '          </table>',
      '        </td>',
      '      </tr>',
      '    </table>',
      '  </body>',
      '</html>',
    ].join(''),
    text: `${greeting}\n\n${verification.text}\n${params.url}`,
  };
}

export function buildResetPasswordEmail(params: {
  url: string;
  userEmail: string;
  userName?: string | null;
  language?: string;
}): { subject: string; html: string; text: string } {
  const copy = authEmailCopy[resolveAuthEmailLanguage(params.language)];
  const greeting = buildGreeting(copy, params.userName);
  const resetPassword = copy.resetPassword;

  return {
    subject: resetPassword.subject,
    html: [
      '<!doctype html>',
      `<html lang="${copy.htmlLang}">`,
      '  <body style="margin:0;padding:24px;background:#f4f6f8;font-family:Arial,Helvetica,sans-serif;">',
      '    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">',
      '      <tr>',
      '        <td align="center">',
      '          <table role="presentation" width="560" cellspacing="0" cellpadding="0" style="background:#ffffff;border-radius:12px;padding:24px;">',
      `            <tr><td style="font-size:16px;line-height:1.6;color:#101828;padding-bottom:12px;">${greeting}</td></tr>`,
      `            <tr><td style="font-size:24px;font-weight:700;color:#101828;padding-bottom:12px;">${resetPassword.heading}</td></tr>`,
      `            <tr><td style="font-size:15px;line-height:1.6;color:#344054;padding-bottom:20px;">${resetPassword.body}</td></tr>`,
      `            <tr><td style="padding-bottom:24px;"><a href="${params.url}" style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:700;">${resetPassword.button}</a></td></tr>`,
      `            <tr><td style="font-size:13px;line-height:1.6;color:#667085;">${resetPassword.fallback}<br />${params.url}</td></tr>`,
      '          </table>',
      '        </td>',
      '      </tr>',
      '    </table>',
      '  </body>',
      '</html>',
    ].join(''),
    text: `${greeting}\n\n${resetPassword.text}\n${params.url}`,
  };
}
