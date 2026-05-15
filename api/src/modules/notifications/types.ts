export const notificationChannels = ['in_app', 'push', 'email'] as const;

export type NotificationChannel = (typeof notificationChannels)[number];

export type NotificationTemplate = {
  title: string;
  body: string;
};

export type NotificationEventDefinition = {
  key: string;
  name: string;
  audience: string;
  audienceLabel: string;
  version: number;
  defaultChannels: NotificationChannel[];
  templates: Partial<Record<NotificationChannel, NotificationTemplate>>;
  metadata: Record<string, string>;
};

export type NotificationCatalog = {
  sourcePath: string;
  loadedAt: Date;
  events: NotificationEventDefinition[];
};

export type NotificationRecipient = {
  userId: string;
  email?: string | null;
  pushTokens?: string[];
  locale?: string;
  metadata?: Record<string, unknown>;
};

export type NotificationVariableValue = string | number | boolean | null | undefined;

export type TriggerNotificationInput = {
  eventKey: string;
  recipients: NotificationRecipient[];
  variables?: Record<string, NotificationVariableValue>;
  channels?: NotificationChannel[];
  dedupeKey?: string;
  payload?: Record<string, unknown>;
  actorUserId?: string | null;
  skipRateLimit?: boolean;
  email?: {
    templateId?: string;
    fromEmail?: string;
    replyTo?: string;
  };
};

export type NotificationDispatchStatus = 'delivered' | 'failed' | 'skipped';

export type NotificationDispatchResultItem = {
  userId: string;
  channel: NotificationChannel;
  status: NotificationDispatchStatus;
  notificationId?: string;
  reason?: string;
};

export type NotificationDispatchResult = {
  eventKey: string;
  processedAt: string;
  items: NotificationDispatchResultItem[];
};

export type EmailRenderedTemplate = {
  subject: string;
  html: string;
  text: string;
};

export type EmailTemplateContext = {
  event: NotificationEventDefinition;
  recipient: NotificationRecipient;
  variables: Record<string, NotificationVariableValue>;
  fallbackTemplate: NotificationTemplate;
};

export type EmailTemplateRenderer = (context: EmailTemplateContext) => EmailRenderedTemplate;

export type NotificationEmailSendRequest = {
  to: string;
  from: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  tags?: Array<{ name: string; value: string }>;
};

export type NotificationEmailSendResult = {
  providerMessageId?: string;
};

export interface NotificationEmailProvider {
  readonly provider: 'resend' | 'brevo';
  send(input: NotificationEmailSendRequest): Promise<NotificationEmailSendResult>;
}

export type NotificationPushMessage = {
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
};

export type NotificationPushTicket = {
  to: string;
  status: 'ok' | 'error';
  id?: string;
  error?: string;
};

export interface NotificationPushProvider {
  send(messages: NotificationPushMessage[]): Promise<NotificationPushTicket[]>;
}

export type NotificationPreferenceInput = {
  eventKey: string;
  channel: NotificationChannel;
  enabled: boolean;
};

export type NotificationPreferenceView = {
  eventKey: string;
  eventName: string;
  channel: NotificationChannel;
  enabled: boolean;
  source: 'default' | 'global' | 'event';
};
