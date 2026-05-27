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

type SupportedEmailLanguage = 'es-AR' | 'en-US' | 'pt-BR' | 'ru';

type LocalizedNotificationCopy = Record<
  SupportedEmailLanguage,
  {
    subject: string;
    text: string;
  }
>;

type LocalizedNotificationRule = {
  tokens: string[];
  copy: LocalizedNotificationCopy;
};

const supportedEmailLanguages = new Set<SupportedEmailLanguage>(['es-AR', 'en-US', 'pt-BR', 'ru']);

const notificationVariableAliases: Record<string, string[]> = {
  destino: ['destination'],
  destination: ['Destino'],
  hora: ['time', 'departureTime'],
  time: ['hora'],
  departuretime: ['hora'],
  'punto de encuentro': ['meetingPoint', 'meeting_point'],
  meetingpoint: ['punto de encuentro'],
  meeting_point: ['punto de encuentro'],
};

const notificationEmailCopy: LocalizedNotificationRule[] = [
  {
    tokens: ['reserva_confirmada', 'booking_confirmed', 'reservation_confirmed'],
    copy: {
      'es-AR': {
        subject: 'Reserva confirmada',
        text: 'Ya tenés tu lugar en el viaje a [destination]. ¡Nos vemos pronto!',
      },
      'en-US': {
        subject: 'Your trip reservation is confirmed',
        text: 'Your seat on the trip to [destination] has been confirmed. See you soon!',
      },
      'pt-BR': {
        subject: 'Sua reserva de viagem foi confirmada',
        text: 'Seu lugar na viagem para [destination] foi confirmado. Até logo!',
      },
      ru: {
        subject: 'Бронирование поездки подтверждено',
        text: 'Ваше место в поездке в [destination] подтверждено. До скорой встречи!',
      },
    },
  },
  {
    tokens: ['recordatorio_24h', 'reminder_24h'],
    copy: {
      'es-AR': {
        subject: 'Recordatorio de viaje',
        text: 'Mañana tenés viaje a [destination] a las [hora]. Revisá los detalles.',
      },
      'en-US': {
        subject: 'Reminder: Your trip is tomorrow',
        text: "Your trip to [destination] departs tomorrow at [hora]. Don't forget!",
      },
      'pt-BR': {
        subject: 'Lembrete: sua viagem é amanhã',
        text: 'Sua viagem para [destination] sai amanhã às [hora]. Confira os detalhes.',
      },
      ru: {
        subject: 'Напоминание: поездка завтра',
        text: 'Ваша поездка в [destination] отправляется завтра в [hora]. Проверьте детали.',
      },
    },
  },
  {
    tokens: ['recordatorio_2h', 'reminder_2h'],
    copy: {
      'es-AR': {
        subject: 'Tu viaje sale en 2 horas',
        text: 'Tu viaje a [destination] sale en 2 horas. El conductor te espera en el punto de encuentro.',
      },
      'en-US': {
        subject: 'Your trip departs in 2 hours',
        text: 'Your trip to [destination] leaves in 2 hours. The driver is waiting at the meeting point.',
      },
      'pt-BR': {
        subject: 'Sua viagem sai em 2 horas',
        text: 'Sua viagem para [destination] sai em 2 horas. O motorista espera no ponto de encontro.',
      },
      ru: {
        subject: 'Ваша поездка отправляется через 2 часа',
        text: 'Ваша поездка в [destination] отправляется через 2 часа. Водитель ждет в месте встречи.',
      },
    },
  },
  {
    tokens: ['viaje_cancelado', 'trip_cancelled', 'trip_canceled'],
    copy: {
      'es-AR': {
        subject: 'Viaje cancelado',
        text: 'El viaje a [destination] fue cancelado. Te devolvimos el dinero.',
      },
      'en-US': {
        subject: 'Trip cancelled',
        text: 'The trip to [destination] has been cancelled. Your money has been refunded.',
      },
      'pt-BR': {
        subject: 'Viagem cancelada',
        text: 'A viagem para [destination] foi cancelada. Seu dinheiro foi reembolsado.',
      },
      ru: {
        subject: 'Поездка отменена',
        text: 'Поездка в [destination] отменена. Деньги возвращены.',
      },
    },
  },
];

function resolveSupportedEmailLanguage(language: string): SupportedEmailLanguage {
  return supportedEmailLanguages.has(language as SupportedEmailLanguage)
    ? (language as SupportedEmailLanguage)
    : 'es-AR';
}

function getHtmlLanguage(language: SupportedEmailLanguage): string {
  switch (language) {
    case 'es-AR':
      return 'es';
    case 'pt-BR':
      return 'pt-BR';
    case 'ru':
      return 'ru';
    case 'en-US':
      return 'en';
  }
}

function getHtmlTitle(language: SupportedEmailLanguage): string {
  switch (language) {
    case 'es-AR':
      return 'Notificaciones Car';
    case 'pt-BR':
      return 'Notificações Car';
    case 'ru':
      return 'Уведомления Car';
    case 'en-US':
      return 'Car Notifications';
  }
}

function renderDefaultHtml(subject: string, textBody: string, language: string = 'es-AR'): string {
  const supportedLanguage = resolveSupportedEmailLanguage(language);
  const safeSubject = escapeHtml(subject);
  const safeBody = escapeHtml(textBody).replaceAll('\n', '<br />');

  return [
    '<!doctype html>',
    `<html lang="${getHtmlLanguage(supportedLanguage)}">`,
    '  <head>',
    '    <meta charset="utf-8" />',
    '    <meta name="viewport" content="width=device-width, initial-scale=1" />',
    `    <title>${getHtmlTitle(supportedLanguage)}</title>`,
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
  const variableEntries = Object.entries(context.variables);

  function resolveVariableValue(key: string, visitedKeys = new Set<string>()): string | null {
    const normalizedKey = key.toLowerCase();
    if (visitedKeys.has(normalizedKey)) {
      return null;
    }
    visitedKeys.add(normalizedKey);

    const direct = context.variables[key];
    if (direct !== undefined && direct !== null) {
      return toSafeText(direct);
    }

    for (const [entryKey, entryValue] of variableEntries) {
      if (
        entryKey.toLowerCase() === normalizedKey &&
        entryValue !== undefined &&
        entryValue !== null
      ) {
        return toSafeText(entryValue);
      }
    }

    const aliases = notificationVariableAliases[normalizedKey] ?? [];
    for (const alias of aliases) {
      const aliasValue = resolveVariableValue(alias, visitedKeys);
      if (aliasValue !== null) {
        return aliasValue;
      }
    }

    return null;
  }

  return template.replace(/\[([^\]]+)\]/g, (_fullMatch, placeholder) => {
    const key = toSafeText(placeholder).trim();

    if (key.length === 0) {
      return '';
    }

    const resolvedValue = resolveVariableValue(key);

    return resolvedValue ?? `[${key}]`;
  });
}

function resolveLocalizedNotificationCopy(
  context: EmailTemplateContext,
  language: SupportedEmailLanguage,
) {
  const eventKey = context.event.key.toLowerCase();
  const rule = notificationEmailCopy.find(({ tokens }) =>
    tokens.some((token) => eventKey.includes(token)),
  );

  return rule?.copy[language];
}

const defaultTemplateRenderer: EmailTemplateRenderer = (context) => {
  const language = resolveSupportedEmailLanguage(context.recipient.locale ?? 'es-AR');

  let subject = replaceVariables(context.fallbackTemplate.title, context);
  let text = replaceVariables(context.fallbackTemplate.body, context);

  const localizedCopy = resolveLocalizedNotificationCopy(context, language);
  if (localizedCopy) {
    subject = replaceVariables(localizedCopy.subject, context);
    text = replaceVariables(localizedCopy.text, context);
  }

  return {
    subject,
    text,
    html: renderDefaultHtml(subject, text, language),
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
