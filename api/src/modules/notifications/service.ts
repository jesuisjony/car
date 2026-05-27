import { EventEmitter } from 'node:events';

import { and, desc, eq, gt, inArray, isNull, lt } from 'drizzle-orm';

import { env } from '../../config/env';
import { db } from '../../lib/db';
import { emailLogs, notificationPreferences, notifications, users } from '../../db/schema';
import { loadNotificationCatalog, createEventMap } from './catalog';
import { DisabledEmailProvider, ResendEmailProvider } from './email-provider';
import { NotificationEmailTemplateRegistry, interpolateNotificationText } from './email-templates';
import { ExpoPushProvider } from './push-provider';
import {
  type NotificationCatalog,
  type NotificationChannel,
  type NotificationDispatchResult,
  type NotificationDispatchResultItem,
  type NotificationEmailProvider,
  type NotificationEventDefinition,
  type NotificationPreferenceInput,
  type NotificationPreferenceView,
  type NotificationPushProvider,
  type NotificationRecipient,
  type TriggerNotificationInput,
} from './types';

export class NotificationServiceError extends Error {
  constructor(
    message: string,
    public readonly code:
      | 'NOTIFICATION_EVENT_NOT_FOUND'
      | 'NOTIFICATION_INVALID_PREFERENCE'
      | 'NOTIFICATION_INVALID_INPUT',
  ) {
    super(message);
    this.name = 'NotificationServiceError';
  }
}

type NotificationServiceOptions = {
  dbClient: typeof db;
  catalog: NotificationCatalog;
  emailProvider: NotificationEmailProvider;
  pushProvider: NotificationPushProvider;
  emailTemplateRegistry?: NotificationEmailTemplateRegistry;
  defaultFromEmail?: string;
  rateLimitWindowSeconds: number;
};

export type ListNotificationsInput = {
  userId: string;
  limit?: number;
  before?: string;
};

export type ListNotificationsResult = {
  items: Array<{
    id: string;
    eventKey: string;
    channel: NotificationChannel;
    title: string;
    body: string;
    payload: Record<string, unknown>;
    deliveryStatus: 'pending' | 'delivered' | 'failed' | 'skipped';
    readAt: string | null;
    sentAt: string | null;
    createdAt: string;
  }>;
  nextCursor: string | null;
};

export type UpdateNotificationPreferencesInput = {
  userId: string;
  entries: NotificationPreferenceInput[];
};

export class NotificationService {
  private readonly eventMap: Map<string, NotificationEventDefinition>;

  private readonly emitter = new EventEmitter();

  private readonly emailTemplateRegistry: NotificationEmailTemplateRegistry;

  constructor(private readonly options: NotificationServiceOptions) {
    // Build a fast lookup map once to avoid repeated linear scans when events are triggered.
    this.eventMap = createEventMap(options.catalog);
    this.emailTemplateRegistry =
      options.emailTemplateRegistry ?? new NotificationEmailTemplateRegistry();
  }

  getCatalog(): NotificationCatalog {
    return this.options.catalog;
  }

  onDispatched(
    listener: (item: NotificationDispatchResultItem & { eventKey: string }) => void,
  ): () => void {
    this.emitter.on('notification:dispatched', listener);
    return () => this.emitter.off('notification:dispatched', listener);
  }

  onEvent(
    eventKey: string,
    listener: (item: NotificationDispatchResultItem & { eventKey: string }) => void,
  ): () => void {
    const topic = `notification:event:${eventKey}`;
    this.emitter.on(topic, listener);
    return () => this.emitter.off(topic, listener);
  }

  private assertEvent(eventKey: string): NotificationEventDefinition {
    const event = this.eventMap.get(eventKey);

    if (!event) {
      throw new NotificationServiceError(
        `Unknown notification event key: ${eventKey}`,
        'NOTIFICATION_EVENT_NOT_FOUND',
      );
    }

    return event;
  }

  private resolveNotificationTemplate(
    event: NotificationEventDefinition,
    channel: NotificationChannel,
  ): { title: string; body: string } {
    const directTemplate = event.templates[channel];
    if (directTemplate) {
      return directTemplate;
    }

    const fallbackTemplate =
      event.templates.in_app ?? event.templates.push ?? event.templates.email;

    if (!fallbackTemplate) {
      throw new NotificationServiceError(
        `Event ${event.key} has no template configured`,
        'NOTIFICATION_INVALID_INPUT',
      );
    }

    return fallbackTemplate;
  }

  private async loadPreferenceRows(userId: string): Promise<
    Array<{
      eventKey: string;
      channel: NotificationChannel;
      enabled: boolean;
    }>
  > {
    const rows = await this.options.dbClient
      .select({
        eventKey: notificationPreferences.eventKey,
        channel: notificationPreferences.channel,
        enabled: notificationPreferences.enabled,
      })
      .from(notificationPreferences)
      .where(eq(notificationPreferences.userId, userId));

    return rows;
  }

  private resolvePreference(
    rows: Array<{ eventKey: string; channel: NotificationChannel; enabled: boolean }>,
    eventKey: string,
    channel: NotificationChannel,
  ): { enabled: boolean; source: 'default' | 'global' | 'event' } {
    const eventSpecific = rows.find((row) => row.eventKey === eventKey && row.channel === channel);
    if (eventSpecific) {
      return {
        enabled: eventSpecific.enabled,
        source: 'event',
      };
    }

    const wildcard = rows.find((row) => row.eventKey === '*' && row.channel === channel);
    if (wildcard) {
      return {
        enabled: wildcard.enabled,
        source: 'global',
      };
    }

    return {
      enabled: true,
      source: 'default',
    };
  }

  private async isRateLimited(
    userId: string,
    eventKey: string,
    channel: NotificationChannel,
    now: Date,
  ): Promise<boolean> {
    // A short anti-spam window limits repeated sends for the same user/event/channel triple.
    const threshold = new Date(now.getTime() - this.options.rateLimitWindowSeconds * 1000);

    const existing = await this.options.dbClient
      .select({ id: notifications.id })
      .from(notifications)
      .where(
        and(
          eq(notifications.userId, userId),
          eq(notifications.eventKey, eventKey),
          eq(notifications.channel, channel),
          gt(notifications.createdAt, threshold),
        ),
      )
      .limit(1);

    return existing.length > 0;
  }

  private async createNotificationRecord(input: {
    userId: string;
    event: NotificationEventDefinition;
    channel: NotificationChannel;
    title: string;
    body: string;
    payload: Record<string, unknown>;
    dedupeKey?: string;
    now: Date;
    status?: 'pending' | 'delivered' | 'failed' | 'skipped';
    providerMessageId?: string;
    providerError?: string;
    readAt?: Date | null;
    sentAt?: Date | null;
  }): Promise<string> {
    // Every channel writes to notifications first, so delivery outcomes can always be audited.
    const inserted = await this.options.dbClient
      .insert(notifications)
      .values({
        userId: input.userId,
        eventKey: input.event.key,
        eventVersion: input.event.version,
        channel: input.channel,
        title: input.title,
        body: input.body,
        payload: input.payload,
        dedupeKey: input.dedupeKey,
        deliveryStatus: input.status ?? 'pending',
        providerMessageId: input.providerMessageId,
        providerError: input.providerError,
        readAt: input.readAt ?? null,
        sentAt: input.sentAt ?? null,
        createdAt: input.now,
        updatedAt: input.now,
      })
      .returning({ id: notifications.id });

    const row = inserted[0];
    if (!row) {
      throw new Error('Failed to create notification record');
    }

    return row.id;
  }

  private emitDispatch(item: NotificationDispatchResultItem, eventKey: string): void {
    const payload = {
      ...item,
      eventKey,
    };

    this.emitter.emit('notification:dispatched', payload);
    this.emitter.emit(`notification:event:${eventKey}`, payload);
  }

  async listUserNotifications(input: ListNotificationsInput): Promise<ListNotificationsResult> {
    const pageSize = Math.max(1, Math.min(input.limit ?? 30, 100));
    const whereClauses = [
      eq(notifications.userId, input.userId),
      eq(notifications.channel, 'in_app' as const),
    ];

    if (input.before) {
      const beforeDate = new Date(input.before);
      if (!Number.isNaN(beforeDate.getTime())) {
        whereClauses.push(lt(notifications.createdAt, beforeDate));
      }
    }

    const rows = await this.options.dbClient
      .select({
        id: notifications.id,
        eventKey: notifications.eventKey,
        channel: notifications.channel,
        title: notifications.title,
        body: notifications.body,
        payload: notifications.payload,
        deliveryStatus: notifications.deliveryStatus,
        readAt: notifications.readAt,
        sentAt: notifications.sentAt,
        createdAt: notifications.createdAt,
      })
      .from(notifications)
      .where(and(...whereClauses))
      .orderBy(desc(notifications.createdAt))
      .limit(pageSize + 1);

    const hasNextPage = rows.length > pageSize;
    const pageItems = hasNextPage ? rows.slice(0, pageSize) : rows;

    const nextCursorCandidate = hasNextPage ? pageItems[pageItems.length - 1]?.createdAt : null;

    return {
      items: pageItems.map((row) => ({
        id: row.id,
        eventKey: row.eventKey,
        channel: row.channel,
        title: row.title,
        body: row.body,
        payload: (row.payload as Record<string, unknown>) ?? {},
        deliveryStatus: row.deliveryStatus,
        readAt: row.readAt ? new Date(row.readAt).toISOString() : null,
        sentAt: row.sentAt ? new Date(row.sentAt).toISOString() : null,
        createdAt: new Date(row.createdAt).toISOString(),
      })),
      nextCursor: nextCursorCandidate ? new Date(nextCursorCandidate).toISOString() : null,
    };
  }

  async markAsRead(input: {
    userId: string;
    notificationIds?: string[];
    markAll?: boolean;
  }): Promise<{ updatedCount: number }> {
    if (!input.markAll && (!input.notificationIds || input.notificationIds.length === 0)) {
      throw new NotificationServiceError(
        'Provide notificationIds or set markAll=true',
        'NOTIFICATION_INVALID_INPUT',
      );
    }

    const now = new Date();
    const conditions = [
      eq(notifications.userId, input.userId),
      eq(notifications.channel, 'in_app' as const),
      isNull(notifications.readAt),
    ];

    if (!input.markAll && input.notificationIds && input.notificationIds.length > 0) {
      conditions.push(inArray(notifications.id, input.notificationIds));
    }

    const updated = await this.options.dbClient
      .update(notifications)
      .set({
        readAt: now,
        updatedAt: now,
      })
      .where(and(...conditions))
      .returning({ id: notifications.id });

    return {
      updatedCount: updated.length,
    };
  }

  async getUserPreferences(userId: string): Promise<NotificationPreferenceView[]> {
    const rows = await this.loadPreferenceRows(userId);
    const preferences: NotificationPreferenceView[] = [];

    for (const event of this.options.catalog.events) {
      for (const channel of event.defaultChannels) {
        // Preference resolution order: event override, channel-wide wildcard, then secure default=true.
        const resolved = this.resolvePreference(rows, event.key, channel);
        preferences.push({
          eventKey: event.key,
          eventName: event.name,
          channel,
          enabled: resolved.enabled,
          source: resolved.source,
        });
      }
    }

    return preferences;
  }

  async updateUserPreferences(
    input: UpdateNotificationPreferencesInput,
  ): Promise<NotificationPreferenceView[]> {
    if (input.entries.length === 0) {
      return this.getUserPreferences(input.userId);
    }

    if (input.entries.length > 100) {
      throw new NotificationServiceError(
        'Too many preference entries in one request',
        'NOTIFICATION_INVALID_INPUT',
      );
    }

    for (const entry of input.entries) {
      const eventExists = entry.eventKey === '*' || this.eventMap.has(entry.eventKey);
      if (!eventExists) {
        throw new NotificationServiceError(
          `Unknown event key in preferences: ${entry.eventKey}`,
          'NOTIFICATION_INVALID_PREFERENCE',
        );
      }
    }

    await this.options.dbClient.transaction(async (tx) => {
      for (const entry of input.entries) {
        await tx
          .insert(notificationPreferences)
          .values({
            userId: input.userId,
            eventKey: entry.eventKey,
            channel: entry.channel,
            enabled: entry.enabled,
            updatedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: [
              notificationPreferences.userId,
              notificationPreferences.eventKey,
              notificationPreferences.channel,
            ],
            set: {
              enabled: entry.enabled,
              updatedAt: new Date(),
            },
          });
      }
    });

    return this.getUserPreferences(input.userId);
  }

  private async dispatchInApp(input: {
    recipient: NotificationRecipient;
    event: NotificationEventDefinition;
    title: string;
    body: string;
    payload: Record<string, unknown>;
    dedupeKey?: string;
    now: Date;
  }): Promise<NotificationDispatchResultItem> {
    const notificationId = await this.createNotificationRecord({
      userId: input.recipient.userId,
      event: input.event,
      channel: 'in_app',
      title: input.title,
      body: input.body,
      payload: input.payload,
      dedupeKey: input.dedupeKey,
      now: input.now,
      status: 'delivered',
      readAt: null,
      sentAt: input.now,
    });

    return {
      userId: input.recipient.userId,
      channel: 'in_app',
      status: 'delivered',
      notificationId,
    };
  }

  private async dispatchPush(input: {
    recipient: NotificationRecipient;
    event: NotificationEventDefinition;
    title: string;
    body: string;
    payload: Record<string, unknown>;
    dedupeKey?: string;
    now: Date;
  }): Promise<NotificationDispatchResultItem> {
    const notificationId = await this.createNotificationRecord({
      userId: input.recipient.userId,
      event: input.event,
      channel: 'push',
      title: input.title,
      body: input.body,
      payload: input.payload,
      dedupeKey: input.dedupeKey,
      now: input.now,
      status: 'pending',
    });

    const pushTokens = input.recipient.pushTokens?.filter((token) => token.trim().length > 0) ?? [];
    if (pushTokens.length === 0) {
      await this.options.dbClient
        .update(notifications)
        .set({
          deliveryStatus: 'skipped',
          providerError: 'Recipient has no push tokens',
          updatedAt: input.now,
        })
        .where(eq(notifications.id, notificationId));

      return {
        userId: input.recipient.userId,
        channel: 'push',
        status: 'skipped',
        notificationId,
        reason: 'Recipient has no push tokens',
      };
    }

    const tickets = await this.options.pushProvider.send(
      pushTokens.map((token) => ({
        to: token,
        title: input.title,
        body: input.body,
        data: input.payload,
      })),
    );

    const successfulTickets = tickets.filter((ticket) => ticket.status === 'ok');
    const failedTickets = tickets.filter((ticket) => ticket.status === 'error');

    const status = successfulTickets.length > 0 ? 'delivered' : 'failed';

    await this.options.dbClient
      .update(notifications)
      .set({
        deliveryStatus: status,
        providerMessageId: successfulTickets[0]?.id ?? null,
        providerError:
          failedTickets.length > 0
            ? failedTickets
                .map((ticket) => ticket.error)
                .filter(
                  (errorText): errorText is string =>
                    typeof errorText === 'string' && errorText.length > 0,
                )
                .join(' | ')
            : null,
        sentAt: status === 'delivered' ? input.now : null,
        updatedAt: input.now,
      })
      .where(eq(notifications.id, notificationId));

    return {
      userId: input.recipient.userId,
      channel: 'push',
      status,
      notificationId,
      reason: failedTickets.length > 0 ? `Failed push tickets: ${failedTickets.length}` : undefined,
    };
  }

  private async dispatchEmail(input: {
    recipient: NotificationRecipient;
    event: NotificationEventDefinition;
    title: string;
    body: string;
    payload: Record<string, unknown>;
    dedupeKey?: string;
    now: Date;
    variables: Record<string, string | number | boolean | null | undefined>;
    templateId?: string;
    fromEmail?: string;
    replyTo?: string;
  }): Promise<NotificationDispatchResultItem> {
    const notificationId = await this.createNotificationRecord({
      userId: input.recipient.userId,
      event: input.event,
      channel: 'email',
      title: input.title,
      body: input.body,
      payload: input.payload,
      dedupeKey: input.dedupeKey,
      now: input.now,
      status: 'pending',
    });

    const recipientEmail = input.recipient.email?.trim();
    const fromEmail = input.fromEmail ?? this.options.defaultFromEmail;

    const fallbackTemplate = this.resolveNotificationTemplate(input.event, 'email');
    // Template rendering is decoupled via registry to support custom transactional templates.
    const rendered = this.emailTemplateRegistry.render(input.templateId, {
      event: input.event,
      recipient: input.recipient,
      variables: input.variables,
      fallbackTemplate,
    });

    if (!recipientEmail) {
      await this.options.dbClient.insert(emailLogs).values({
        notificationId,
        userId: input.recipient.userId,
        eventKey: input.event.key,
        provider: this.options.emailProvider.provider,
        fromEmail: fromEmail ?? 'disabled@local.test',
        toEmail: 'missing-recipient-email@local.test',
        templateId: input.templateId,
        subject: rendered.subject,
        htmlBody: rendered.html,
        textBody: rendered.text,
        metadata: input.payload,
        deliveryStatus: 'skipped',
        providerError: 'Recipient has no email address',
        createdAt: input.now,
        updatedAt: input.now,
      });

      await this.options.dbClient
        .update(notifications)
        .set({
          deliveryStatus: 'skipped',
          providerError: 'Recipient has no email address',
          updatedAt: input.now,
        })
        .where(eq(notifications.id, notificationId));

      return {
        userId: input.recipient.userId,
        channel: 'email',
        status: 'skipped',
        notificationId,
        reason: 'Recipient has no email address',
      };
    }

    if (!fromEmail) {
      await this.options.dbClient.insert(emailLogs).values({
        notificationId,
        userId: input.recipient.userId,
        eventKey: input.event.key,
        provider: this.options.emailProvider.provider,
        fromEmail: 'missing-from-email@local.test',
        toEmail: recipientEmail,
        templateId: input.templateId,
        subject: rendered.subject,
        htmlBody: rendered.html,
        textBody: rendered.text,
        metadata: input.payload,
        deliveryStatus: 'failed',
        providerError: 'Missing sender email configuration',
        createdAt: input.now,
        updatedAt: input.now,
      });

      await this.options.dbClient
        .update(notifications)
        .set({
          deliveryStatus: 'failed',
          providerError: 'Missing sender email configuration',
          updatedAt: input.now,
        })
        .where(eq(notifications.id, notificationId));

      return {
        userId: input.recipient.userId,
        channel: 'email',
        status: 'failed',
        notificationId,
        reason: 'Missing sender email configuration',
      };
    }

    try {
      const emailResult = await this.options.emailProvider.send({
        to: recipientEmail,
        from: fromEmail,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
        replyTo: input.replyTo,
        tags: [
          {
            name: 'event_key',
            value: input.event.key,
          },
        ],
      });

      await this.options.dbClient.insert(emailLogs).values({
        notificationId,
        userId: input.recipient.userId,
        eventKey: input.event.key,
        provider: this.options.emailProvider.provider,
        fromEmail,
        toEmail: recipientEmail,
        templateId: input.templateId,
        subject: rendered.subject,
        htmlBody: rendered.html,
        textBody: rendered.text,
        metadata: input.payload,
        deliveryStatus: 'sent',
        providerMessageId: emailResult.providerMessageId,
        sentAt: input.now,
        createdAt: input.now,
        updatedAt: input.now,
      });

      await this.options.dbClient
        .update(notifications)
        .set({
          deliveryStatus: 'delivered',
          providerMessageId: emailResult.providerMessageId ?? null,
          sentAt: input.now,
          updatedAt: input.now,
        })
        .where(eq(notifications.id, notificationId));

      return {
        userId: input.recipient.userId,
        channel: 'email',
        status: 'delivered',
        notificationId,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown email delivery failure';

      await this.options.dbClient.insert(emailLogs).values({
        notificationId,
        userId: input.recipient.userId,
        eventKey: input.event.key,
        provider: this.options.emailProvider.provider,
        fromEmail,
        toEmail: recipientEmail,
        templateId: input.templateId,
        subject: rendered.subject,
        htmlBody: rendered.html,
        textBody: rendered.text,
        metadata: input.payload,
        deliveryStatus: 'failed',
        providerError: errorMessage,
        createdAt: input.now,
        updatedAt: input.now,
      });

      await this.options.dbClient
        .update(notifications)
        .set({
          deliveryStatus: 'failed',
          providerError: errorMessage,
          updatedAt: input.now,
        })
        .where(eq(notifications.id, notificationId));

      return {
        userId: input.recipient.userId,
        channel: 'email',
        status: 'failed',
        notificationId,
        reason: errorMessage,
      };
    }
  }

  private resolveChannels(
    event: NotificationEventDefinition,
    channelsOverride: NotificationChannel[] | undefined,
  ): NotificationChannel[] {
    if (!channelsOverride || channelsOverride.length === 0) {
      return event.defaultChannels;
    }

    return channelsOverride;
  }

  async trigger(input: TriggerNotificationInput): Promise<NotificationDispatchResult> {
    if (input.recipients.length === 0) {
      throw new NotificationServiceError(
        'At least one recipient is required',
        'NOTIFICATION_INVALID_INPUT',
      );
    }

    const event = this.assertEvent(input.eventKey);
    const channels = this.resolveChannels(event, input.channels);
    const variables = input.variables ?? {};

    const now = new Date();
    const resultItems: NotificationDispatchResultItem[] = [];

    for (const recipient of input.recipients) {
      const preferenceRows = await this.loadPreferenceRows(recipient.userId);

      for (const channel of channels) {
        // Delivery pipeline: preference check -> anti-spam guard -> channel-specific dispatch.
        const resolvedPreference = this.resolvePreference(preferenceRows, event.key, channel);

        if (!resolvedPreference.enabled) {
          const item: NotificationDispatchResultItem = {
            userId: recipient.userId,
            channel,
            status: 'skipped',
            reason: `Preference disabled (${resolvedPreference.source})`,
          };
          resultItems.push(item);
          this.emitDispatch(item, event.key);
          continue;
        }

        if (!input.skipRateLimit) {
          const rateLimited = await this.isRateLimited(recipient.userId, event.key, channel, now);
          if (rateLimited) {
            const item: NotificationDispatchResultItem = {
              userId: recipient.userId,
              channel,
              status: 'skipped',
              reason: 'Rate limit window active',
            };
            resultItems.push(item);
            this.emitDispatch(item, event.key);
            continue;
          }
        }

        const template = this.resolveNotificationTemplate(event, channel);
        const title = interpolateNotificationText(template.title, variables);
        const body = interpolateNotificationText(template.body, variables);
        const payload: Record<string, unknown> = {
          ...(input.payload ?? {}),
          actorUserId: input.actorUserId ?? null,
          eventKey: event.key,
          eventName: event.name,
        };

        const channelResult =
          channel === 'in_app'
            ? await this.dispatchInApp({
                recipient,
                event,
                title,
                body,
                payload,
                dedupeKey: input.dedupeKey,
                now,
              })
            : channel === 'push'
              ? await this.dispatchPush({
                  recipient,
                  event,
                  title,
                  body,
                  payload,
                  dedupeKey: input.dedupeKey,
                  now,
                })
              : await this.dispatchEmail({
                  recipient,
                  event,
                  title,
                  body,
                  payload,
                  dedupeKey: input.dedupeKey,
                  now,
                  variables,
                  templateId: input.email?.templateId,
                  fromEmail: input.email?.fromEmail,
                  replyTo: input.email?.replyTo,
                });

        resultItems.push(channelResult);
        this.emitDispatch(channelResult, event.key);
      }
    }

    return {
      eventKey: event.key,
      processedAt: now.toISOString(),
      items: resultItems,
    };
  }

  async triggerByUserIds(input: {
    eventKey: string;
    userIds: string[];
    channels?: NotificationChannel[];
    variables?: Record<string, string | number | boolean | null | undefined>;
    dedupeKey?: string;
    payload?: Record<string, unknown>;
    actorUserId?: string;
    skipRateLimit?: boolean;
    email?: {
      templateId?: string;
      fromEmail?: string;
      replyTo?: string;
    };
  }): Promise<NotificationDispatchResult> {
    if (input.userIds.length === 0) {
      throw new NotificationServiceError(
        'At least one userId is required',
        'NOTIFICATION_INVALID_INPUT',
      );
    }

    const recipients = await this.options.dbClient
      .select({
        id: users.id,
        email: users.email,
        preferredLanguage: users.preferredLanguage,
      })
      .from(users)
      .where(inArray(users.id, input.userIds));

    return this.trigger({
      eventKey: input.eventKey,
      recipients: recipients.map((recipient) => ({
        userId: recipient.id,
        email: recipient.email,
        locale: recipient.preferredLanguage ?? undefined,
      })),
      channels: input.channels,
      variables: input.variables,
      dedupeKey: input.dedupeKey,
      payload: input.payload,
      actorUserId: input.actorUserId,
      skipRateLimit: input.skipRateLimit,
      email: input.email,
    });
  }
}

let serviceSingleton: NotificationService | null = null;

function createEmailProvider(): NotificationEmailProvider {
  if (env.RESEND_API_KEY && env.RESEND_FROM_EMAIL) {
    return new ResendEmailProvider(env.RESEND_API_KEY);
  }

  return new DisabledEmailProvider();
}

export function getNotificationService(): NotificationService {
  if (serviceSingleton) {
    return serviceSingleton;
  }

  const catalog = loadNotificationCatalog(env.NOTIFICATIONS_CONFIG_PATH);

  serviceSingleton = new NotificationService({
    dbClient: db,
    catalog,
    emailProvider: createEmailProvider(),
    pushProvider: new ExpoPushProvider(),
    defaultFromEmail: env.RESEND_FROM_EMAIL,
    rateLimitWindowSeconds: env.NOTIFICATION_RATE_LIMIT_WINDOW_SECONDS,
  });

  return serviceSingleton;
}
