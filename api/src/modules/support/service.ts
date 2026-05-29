import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';

import {
  buildChatwootIdentifierHash,
  ChatwootApiError,
  createChatwootApiClient,
  type ChatwootApiClient,
  verifyChatwootWebhookSignature,
} from '@car/integrations';

import { env } from '../../config/env';
import { users } from '../../db/schema';
import { db } from '../../lib/db';
import type {
  ChatwootWebhookProcessingResult,
  OpenSupportConversationInput,
  OpenSupportConversationResponse,
  SupportBootstrapResponse,
} from './types';

type SupportUserProfile = {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  verificationStatus: string;
  verificationLevel: string;
  createdAt: Date;
};

type SupportRepository = {
  findUserById(userId: string): Promise<SupportUserProfile | null>;
};

type SupportServiceOptions = {
  repository: SupportRepository;
  chatwootClient?: ChatwootApiClient;
};

type ChatwootWebhookPayload = {
  event?: unknown;
  conversation?: {
    id?: unknown;
  };
};

type ChatwootContactCandidate = {
  id: number;
  identifier: string | null;
  email: string | null;
};

type ChatwootConversationCreateConfig = {
  baseUrl: string;
  accountId: number;
  apiAccessToken: string;
  inboxId: number;
};

export class SupportServiceError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code:
      | 'SUPPORT_UNAUTHORIZED'
      | 'SUPPORT_USER_NOT_FOUND'
      | 'SUPPORT_UNAVAILABLE'
      | 'SUPPORT_INVALID_WEBHOOK'
      | 'SUPPORT_PROVIDER_ERROR',
    message: string,
  ) {
    super(message);
    this.name = 'SupportServiceError';
  }
}

function getConversationConfig(): ChatwootConversationCreateConfig {
  if (
    !env.CHATWOOT_BASE_URL ||
    !env.CHATWOOT_ACCOUNT_ID ||
    !env.CHATWOOT_API_ACCESS_TOKEN ||
    !env.CHATWOOT_API_INBOX_ID
  ) {
    throw new SupportServiceError(
      503,
      'SUPPORT_UNAVAILABLE',
      'Chatwoot server integration is not configured',
    );
  }

  return {
    baseUrl: env.CHATWOOT_BASE_URL,
    accountId: env.CHATWOOT_ACCOUNT_ID,
    apiAccessToken: env.CHATWOOT_API_ACCESS_TOKEN,
    inboxId: env.CHATWOOT_API_INBOX_ID,
  };
}

function parseWebhookPayload(rawBody: string): ChatwootWebhookPayload {
  if (!rawBody.trim()) {
    return {};
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(rawBody) as unknown;
  } catch {
    throw new SupportServiceError(400, 'SUPPORT_INVALID_WEBHOOK', 'Invalid Chatwoot webhook body');
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return {};
  }

  return parsed as ChatwootWebhookPayload;
}

function toConversationId(payload: ChatwootWebhookPayload): number | null {
  const conversation = payload.conversation;
  if (!conversation || typeof conversation !== 'object') {
    return null;
  }

  return typeof conversation.id === 'number' ? conversation.id : null;
}

function toEventName(payload: ChatwootWebhookPayload): string | null {
  return typeof payload.event === 'string' ? payload.event : null;
}

function buildChatwootClient(config: ChatwootConversationCreateConfig): ChatwootApiClient {
  return createChatwootApiClient({
    baseUrl: config.baseUrl,
    accountId: config.accountId,
    apiAccessToken: config.apiAccessToken,
  });
}

function buildRepository(): SupportRepository {
  return {
    async findUserById(userId) {
      const rows = await db
        .select({
          id: users.id,
          fullName: users.fullName,
          email: users.email,
          phoneNumber: users.phoneNumber,
          verificationStatus: users.verificationStatus,
          verificationLevel: users.verificationLevel,
          createdAt: users.createdAt,
        })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      return rows[0] ?? null;
    },
  };
}

export class SupportService {
  constructor(private readonly options: SupportServiceOptions) {}

  private async requireUser(userId: string): Promise<SupportUserProfile> {
    const user = await this.options.repository.findUserById(userId);

    if (!user) {
      throw new SupportServiceError(404, 'SUPPORT_USER_NOT_FOUND', 'User not found');
    }

    return user;
  }

  private getIdentifierHash(identifier: string): string | null {
    if (!env.CHATWOOT_CLIENT_HMAC_TOKEN) {
      return null;
    }

    return buildChatwootIdentifierHash({
      identifier,
      hmacToken: env.CHATWOOT_CLIENT_HMAC_TOKEN,
    });
  }

  private async resolveOrCreateContact(
    chatwootClient: ChatwootApiClient,
    config: ChatwootConversationCreateConfig,
    user: SupportUserProfile,
  ): Promise<ChatwootContactCandidate> {
    try {
      const created = await chatwootClient.createContact({
        inboxId: config.inboxId,
        name: user.fullName,
        email: user.email,
        phoneNumber: user.phoneNumber ?? undefined,
        identifier: user.id,
        identifierHash: this.getIdentifierHash(user.id) ?? undefined,
        additionalAttributes: {
          source: 'car_api',
          verification_status: user.verificationStatus,
          verification_level: user.verificationLevel,
        },
        customAttributes: {
          car_user_id: user.id,
        },
      });

      return {
        id: created.id,
        identifier: created.identifier,
        email: created.email,
      };
    } catch (error) {
      if (!(error instanceof ChatwootApiError) || ![400, 409, 422].includes(error.statusCode)) {
        throw error;
      }

      const searchResults = await chatwootClient.searchContactsByEmail(user.email);
      const existing =
        searchResults.find((contact) => contact.identifier === user.id) ??
        searchResults.find((contact) => contact.email === user.email);

      if (!existing) {
        throw error;
      }

      return {
        id: existing.id,
        identifier: existing.identifier,
        email: existing.email,
      };
    }
  }

  async bootstrapClientSession(userId: string): Promise<SupportBootstrapResponse> {
    if (!env.CHATWOOT_BASE_URL || !env.CHATWOOT_CLIENT_INBOX_IDENTIFIER) {
      throw new SupportServiceError(
        503,
        'SUPPORT_UNAVAILABLE',
        'Chatwoot client integration is not configured',
      );
    }

    const user = await this.requireUser(userId);

    return {
      provider: 'chatwoot',
      baseUrl: env.CHATWOOT_BASE_URL,
      inboxIdentifier: env.CHATWOOT_CLIENT_INBOX_IDENTIFIER,
      contactIdentifier: user.id,
      identifierHash: this.getIdentifierHash(user.id),
    };
  }

  async openSupportConversation(
    userId: string,
    input: OpenSupportConversationInput,
  ): Promise<OpenSupportConversationResponse> {
    const user = await this.requireUser(userId);
    const config = getConversationConfig();
    const chatwootClient = this.options.chatwootClient ?? buildChatwootClient(config);

    try {
      const contact = await this.resolveOrCreateContact(chatwootClient, config, user);
      const conversation = await chatwootClient.createConversation({
        sourceId: input.requestKey ?? randomUUID(),
        inboxId: config.inboxId,
        contactId: contact.id,
        status: 'open',
        customAttributes: {
          car_user_id: user.id,
          source: input.source,
          subject: input.subject ?? null,
          booking_id: input.bookingId ?? null,
          trip_id: input.tripId ?? null,
          payment_id: input.paymentId ?? null,
          verification_session_id: input.verificationSessionId ?? null,
        },
      });

      let createdMessageId: number | null = null;
      if (input.initialMessage) {
        const message = await chatwootClient.createMessage({
          conversationId: conversation.id,
          content: input.initialMessage,
          messageType: 'incoming',
        });

        createdMessageId = message.id;
      }

      return {
        provider: 'chatwoot',
        contactId: contact.id,
        conversationId: conversation.id,
        messageId: createdMessageId,
      };
    } catch (error) {
      throw new SupportServiceError(
        502,
        'SUPPORT_PROVIDER_ERROR',
        error instanceof Error ? error.message : 'Chatwoot provider request failed',
      );
    }
  }

  processChatwootWebhook(input: {
    rawBody: string;
    signatureHeader: string;
  }): ChatwootWebhookProcessingResult {
    const signatureRequired = Boolean(env.CHATWOOT_WEBHOOK_SECRET);
    const signatureVerified = signatureRequired
      ? verifyChatwootWebhookSignature({
          webhookSecret: env.CHATWOOT_WEBHOOK_SECRET ?? '',
          rawBody: input.rawBody,
          signatureHeader: input.signatureHeader,
        })
      : false;

    if (signatureRequired && !signatureVerified) {
      throw new SupportServiceError(
        401,
        'SUPPORT_INVALID_WEBHOOK',
        'Invalid Chatwoot webhook signature',
      );
    }

    const payload = parseWebhookPayload(input.rawBody);

    return {
      accepted: true,
      signatureVerified,
      event: toEventName(payload),
      conversationId: toConversationId(payload),
    };
  }
}

let supportServiceSingleton: SupportService | null = null;

export function getSupportService(): SupportService {
  if (supportServiceSingleton) {
    return supportServiceSingleton;
  }

  supportServiceSingleton = new SupportService({
    repository: buildRepository(),
  });

  return supportServiceSingleton;
}
