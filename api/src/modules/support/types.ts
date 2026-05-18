export type SupportBootstrapResponse = {
  provider: 'chatwoot';
  baseUrl: string;
  inboxIdentifier: string;
  contactIdentifier: string;
  identifierHash: string | null;
};

export type OpenSupportConversationInput = {
  source: 'app' | 'web';
  initialMessage?: string;
  subject?: string;
  bookingId?: string;
  rideId?: string;
  paymentId?: string;
  verificationSessionId?: string;
  requestKey?: string;
};

export type OpenSupportConversationResponse = {
  provider: 'chatwoot';
  contactId: number;
  conversationId: number;
  messageId: number | null;
};

export type ChatwootWebhookProcessingResult = {
  accepted: boolean;
  signatureVerified: boolean;
  event: string | null;
  conversationId: number | null;
};
