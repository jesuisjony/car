export type ChatwootApiClientConfig = {
  baseUrl: string;
  accountId: number;
  apiAccessToken: string;
};

export type ChatwootCreateContactInput = {
  inboxId: number;
  name: string;
  email?: string;
  phoneNumber?: string;
  identifier: string;
  identifierHash?: string;
  additionalAttributes?: Record<string, unknown>;
  customAttributes?: Record<string, unknown>;
};

export type ChatwootContact = {
  id: number;
  identifier: string | null;
  email: string | null;
  name: string | null;
  phoneNumber: string | null;
};

export type ChatwootCreateConversationInput = {
  sourceId: string;
  inboxId: number;
  contactId: number;
  customAttributes?: Record<string, unknown>;
  additionalAttributes?: Record<string, unknown>;
  status?: 'open' | 'pending' | 'resolved';
};

export type ChatwootConversation = {
  id: number;
  accountId: number;
  inboxId: number;
};

export type ChatwootCreateMessageInput = {
  conversationId: number;
  content: string;
  messageType?: 'outgoing' | 'incoming';
  private?: boolean;
};

export type ChatwootMessage = {
  id: number;
  conversationId: number;
  status: string | null;
};

export class ChatwootApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly responseBody?: string,
  ) {
    super(message);
    this.name = 'ChatwootApiError';
  }
}

export type VerifyChatwootWebhookSignatureInput = {
  webhookSecret: string;
  rawBody: string;
  signatureHeader: string;
};
