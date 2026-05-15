import {
  type EmailRenderedTemplate,
  type EmailTemplateContext,
  type EmailTemplateRenderer,
} from './types';

function toSafeText(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }

  return String(value);
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderDefaultHtml(subject: string, textBody: string): string {
  const safeSubject = escapeHtml(subject);
  const safeBody = escapeHtml(textBody).replaceAll('\n', '<br />');

  return [
    '<!doctype html>',
    '<html lang="en">',
    '  <head>',
    '    <meta charset="utf-8" />',
    '    <meta name="viewport" content="width=device-width, initial-scale=1" />',
    '    <title>Car Notifications</title>',
    '  </head>',
    '  <body style="margin:0;padding:0;background:#f4f6f8;font-family:Arial,Helvetica,sans-serif;">',
    '    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 0;">',
    '      <tr>',
    '        <td align="center">',
    '          <table role="presentation" width="560" cellspacing="0" cellpadding="0" style="background:#ffffff;border-radius:12px;padding:24px;">',
    `            <tr><td style="font-size:22px;font-weight:700;color:#101828;padding-bottom:12px;">${safeSubject}</td></tr>`,
    `            <tr><td style="font-size:15px;line-height:1.6;color:#344054;">${safeBody}</td></tr>`,
    '          </table>',
    '        </td>',
    '      </tr>',
    '    </table>',
    '  </body>',
    '</html>',
  ].join('');
}

function replaceVariables(template: string, context: EmailTemplateContext): string {
  return template.replace(/\[([^\]]+)\]/g, (_fullMatch, placeholder) => {
    const key = toSafeText(placeholder).trim();

    if (key.length === 0) {
      return '';
    }

    const direct = context.variables[key];
    if (direct !== undefined && direct !== null) {
      return toSafeText(direct);
    }

    const normalizedKey = key.toLowerCase();

    for (const [entryKey, entryValue] of Object.entries(context.variables)) {
      if (entryKey.toLowerCase() === normalizedKey) {
        return toSafeText(entryValue);
      }
    }

    return `[${key}]`;
  });
}

const defaultTemplateRenderer: EmailTemplateRenderer = (context) => {
  const subject = replaceVariables(context.fallbackTemplate.title, context);
  const text = replaceVariables(context.fallbackTemplate.body, context);

  return {
    subject,
    text,
    html: renderDefaultHtml(subject, text),
  };
};

export class NotificationEmailTemplateRegistry {
  private readonly renderers = new Map<string, EmailTemplateRenderer>();

  constructor() {
    this.renderers.set('default', defaultTemplateRenderer);
  }

  register(templateId: string, renderer: EmailTemplateRenderer): void {
    this.renderers.set(templateId, renderer);
  }

  render(templateId: string | undefined, context: EmailTemplateContext): EmailRenderedTemplate {
    const renderer =
      (templateId ? this.renderers.get(templateId) : null) ??
      this.renderers.get('default') ??
      defaultTemplateRenderer;

    return renderer(context);
  }
}

export function interpolateNotificationText(
  template: string,
  variables: Record<string, string | number | boolean | null | undefined>,
): string {
  return template.replace(/\[([^\]]+)\]/g, (_fullMatch, placeholder) => {
    const key = String(placeholder).trim();
    if (key.length === 0) {
      return '';
    }

    const directValue = variables[key];
    if (directValue !== undefined && directValue !== null) {
      return String(directValue);
    }

    const normalizedKey = key.toLowerCase();
    for (const [entryKey, entryValue] of Object.entries(variables)) {
      if (
        entryKey.toLowerCase() === normalizedKey &&
        entryValue !== undefined &&
        entryValue !== null
      ) {
        return String(entryValue);
      }
    }

    return `[${key}]`;
  });
}
