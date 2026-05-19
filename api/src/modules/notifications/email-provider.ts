import {
  type NotificationEmailProvider,
  type NotificationEmailSendRequest,
  type NotificationEmailSendResult,
} from './types';

type ResendSendEmailResponse = {
  id?: string;
  message?: string;
};

export class ResendEmailProvider implements NotificationEmailProvider {
  readonly provider = 'resend' as const;

  constructor(
    private readonly apiKey: string,
    private readonly baseUrl: string = 'https://api.resend.com',
    private readonly userAgent: string = 'car-api/0.1',
  ) {}

  async send(input: NotificationEmailSendRequest): Promise<NotificationEmailSendResult> {
    const response = await fetch(`${this.baseUrl}/emails`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        'User-Agent': this.userAgent,
      },
      body: JSON.stringify({
        from: input.from,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
        reply_to: input.replyTo,
        tags: input.tags,
      }),
    });

    if (!response.ok) {
      const payload = await response.text();
      throw new Error(`Resend send failed with status ${response.status}: ${payload}`);
    }

    const payload = (await response.json()) as ResendSendEmailResponse;

    return {
      providerMessageId: payload.id,
    };
  }
}

export class DisabledEmailProvider implements NotificationEmailProvider {
  readonly provider = 'resend' as const;

  async send(input: NotificationEmailSendRequest): Promise<NotificationEmailSendResult> {
    void input;
    throw new Error('Email provider is disabled. Configure RESEND_API_KEY and RESEND_FROM_EMAIL.');
  }
}
