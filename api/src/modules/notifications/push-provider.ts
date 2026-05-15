import {
  type NotificationPushMessage,
  type NotificationPushProvider,
  type NotificationPushTicket,
} from './types';

type ExpoPushResponse = {
  data?: Array<{
    status: 'ok' | 'error';
    id?: string;
    message?: string;
    details?: {
      error?: string;
    };
  }>;
};

function isExpoPushToken(token: string): boolean {
  return (
    /^ExponentPushToken\[[A-Za-z0-9]+\]$/.test(token) ||
    /^ExpoPushToken\[[A-Za-z0-9]+\]$/.test(token)
  );
}

export class ExpoPushProvider implements NotificationPushProvider {
  constructor(private readonly endpoint: string = 'https://exp.host/--/api/v2/push/send') {}

  async send(messages: NotificationPushMessage[]): Promise<NotificationPushTicket[]> {
    if (messages.length === 0) {
      return [];
    }

    const validMessages = messages.filter((message) => isExpoPushToken(message.to));
    const invalidMessages = messages.filter((message) => !isExpoPushToken(message.to));

    const invalidTickets: NotificationPushTicket[] = invalidMessages.map((message) => ({
      to: message.to,
      status: 'error',
      error: 'Invalid Expo push token format',
    }));

    if (validMessages.length === 0) {
      return invalidTickets;
    }

    const response = await fetch(this.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(validMessages),
    });

    if (!response.ok) {
      const payload = await response.text();
      return [
        ...invalidTickets,
        ...validMessages.map((message) => ({
          to: message.to,
          status: 'error' as const,
          error: `Expo push request failed with status ${response.status}: ${payload}`,
        })),
      ];
    }

    const payload = (await response.json()) as ExpoPushResponse;

    const validTickets: NotificationPushTicket[] = validMessages.map((message, index) => {
      const ticket = payload.data?.[index];
      if (!ticket) {
        return {
          to: message.to,
          status: 'error',
          error: 'Missing Expo push ticket response',
        };
      }

      return {
        to: message.to,
        status: ticket.status,
        id: ticket.id,
        error: ticket.message ?? ticket.details?.error,
      };
    });

    return [...invalidTickets, ...validTickets];
  }
}
