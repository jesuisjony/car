import type { DiditSessionCreateInput, DiditSessionCreateResponse } from '@car/shared';

export type DiditClientConfig = {
  apiKey: string;
  workflowId: string;
  apiBaseUrl?: string;
};

export type CreateDiditSessionInput = DiditSessionCreateInput;

export type CreateDiditSessionResult = DiditSessionCreateResponse;

export type RetrieveDiditSessionDecisionInput = {
  sessionId: string;
};

export type VerifyDiditWebhookSignatureInput = {
  webhookSecret: string;
  webhookSecretFallback?: string;
  signatureV2?: string;
  signatureSimple?: string;
  signature?: string;
  timestampHeader?: string;
  rawBody?: string;
  payload?: unknown;
};
