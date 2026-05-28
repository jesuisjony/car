import {
  type ChatwootApiClientConfig,
  ChatwootApiError,
  type ChatwootContact,
  type ChatwootConversation,
  type ChatwootCreateContactInput,
  type ChatwootCreateConversationInput,
  type ChatwootCreateMessageInput,
  type ChatwootMessage,
} from './types';

type ChatwootApiClientOptions = {
  fetchImpl?: typeof fetch;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toNullableString(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function toNullableNumber(value: unknown): number | null {
  return typeof value === 'number' ? value : null;
}

function buildApiUrl(config: ChatwootApiClientConfig, path: string): string {
  const root = config.baseUrl.endsWith('/') ? config.baseUrl : `${config.baseUrl}/`;
  return new URL(path, root).toString();
}

function mapContact(value: Record<string, unknown>): ChatwootContact | null {
  const id = toNullableNumber(value.id);
  if (id === null) {
    return null;
  }

  return {
    id,
    identifier: toNullableString(value.identifier),
    email: toNullableString(value.email),
    name: toNullableString(value.name),
    phoneNumber: toNullableString(value.phone_number),
  };
}

function mapConversation(value: Record<string, unknown>): ChatwootConversation | null {
  const id = toNullableNumber(value.id);
  const accountId = toNullableNumber(value.account_id);
  const inboxId = toNullableNumber(value.inbox_id);

  if (id === null || accountId === null || inboxId === null) {
    return null;
  }

  return {
    id,
    accountId,
    inboxId,
  };
}

function mapMessage(value: Record<string, unknown>): ChatwootMessage | null {
  const id = toNullableNumber(value.id);
  const conversationId = toNullableNumber(value.conversation_id);
  if (id === null || conversationId === null) {
    return null;
  }

  return {
    id,
    conversationId,
    status: toNullableString(value.status),
  };
}

export function createChatwootApiClient(
  config: ChatwootApiClientConfig,
  options?: ChatwootApiClientOptions,
) {
  const fetchImpl = options?.fetchImpl ?? fetch;

  async function request<TResponse>(
    path: string,
    init: RequestInit,
    mapPayload: (payload: unknown) => TResponse,
  ): Promise<TResponse> {
    const response = await fetchImpl(buildApiUrl(config, path), {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        api_access_token: config.apiAccessToken,
        ...(init.headers ?? {}),
      },
    });

    if (!response.ok) {
      const responseBody = await response.text();
      throw new ChatwootApiError(
        `Chatwoot request failed with status ${response.status}`,
        response.status,
        responseBody,
      );
    }

    const payload = (await response.json()) as unknown;
    return mapPayload(payload);
  }

  return {
    async createContact(input: ChatwootCreateContactInput): Promise<ChatwootContact> {
      return request(
        `/api/v1/accounts/${config.accountId}/contacts`,
        {
          method: 'POST',
          body: JSON.stringify({
            inbox_id: input.inboxId,
            name: input.name,
            email: input.email,
            phone_number: input.phoneNumber,
            identifier: input.identifier,
            identifier_hash: input.identifierHash,
            additional_attributes: input.additionalAttributes ?? {},
            custom_attributes: input.customAttributes ?? {},
          }),
        },
        (payload) => {
          if (!isRecord(payload)) {
            throw new Error('Chatwoot createContact payload is invalid');
          }

          const rootContact = mapContact(payload);
          if (rootContact) {
            return rootContact;
          }

          const payloadItems = payload.payload;
          if (!Array.isArray(payloadItems) || payloadItems.length === 0) {
            throw new Error('Chatwoot createContact response does not include contact payload');
          }

          const firstItem = payloadItems[0];
          if (!isRecord(firstItem)) {
            throw new Error('Chatwoot createContact item is invalid');
          }

          const contact = mapContact(firstItem);
          if (!contact) {
            throw new Error('Chatwoot createContact item is missing id');
          }

          return contact;
        },
      );
    },

    async searchContactsByEmail(email: string): Promise<ChatwootContact[]> {
      const encodedEmail = encodeURIComponent(email);

      return request(
        `/api/v1/accounts/${config.accountId}/contacts/search?q=${encodedEmail}`,
        {
          method: 'GET',
        },
        (payload) => {
          if (!isRecord(payload)) {
            return [];
          }

          const payloadItems = payload.payload;
          if (!Array.isArray(payloadItems)) {
            return [];
          }

          return payloadItems
            .map((item) => (isRecord(item) ? mapContact(item) : null))
            .filter((item): item is ChatwootContact => item !== null);
        },
      );
    },

    async createConversation(
      input: ChatwootCreateConversationInput,
    ): Promise<ChatwootConversation> {
      return request(
        `/api/v1/accounts/${config.accountId}/conversations`,
        {
          method: 'POST',
          body: JSON.stringify({
            source_id: input.sourceId,
            inbox_id: input.inboxId,
            contact_id: input.contactId,
            custom_attributes: input.customAttributes ?? {},
            additional_attributes: input.additionalAttributes ?? {},
            status: input.status ?? 'open',
          }),
        },
        (payload) => {
          if (!isRecord(payload)) {
            throw new Error('Chatwoot createConversation payload is invalid');
          }

          const conversation = mapConversation(payload);
          if (!conversation) {
            throw new Error('Chatwoot createConversation response is missing required fields');
          }

          return conversation;
        },
      );
    },

    async createMessage(input: ChatwootCreateMessageInput): Promise<ChatwootMessage> {
      return request(
        `/api/v1/accounts/${config.accountId}/conversations/${input.conversationId}/messages`,
        {
          method: 'POST',
          body: JSON.stringify({
            content: input.content,
            message_type: input.messageType ?? 'outgoing',
            private: input.private ?? false,
          }),
        },
        (payload) => {
          if (!isRecord(payload)) {
            throw new Error('Chatwoot createMessage payload is invalid');
          }

          const message = mapMessage(payload);
          if (!message) {
            throw new Error('Chatwoot createMessage response is missing required fields');
          }

          return message;
        },
      );
    },
  };
}

export type ChatwootApiClient = ReturnType<typeof createChatwootApiClient>;
