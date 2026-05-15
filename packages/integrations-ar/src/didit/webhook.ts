import { createHmac, timingSafeEqual } from 'node:crypto';

import type { VerifyDiditWebhookSignatureInput } from './types';

function isFreshTimestamp(timestampHeader?: string): boolean {
  if (!timestampHeader) {
    return false;
  }

  const incomingTime = Number.parseInt(timestampHeader, 10);
  if (Number.isNaN(incomingTime)) {
    return false;
  }

  const currentTime = Math.floor(Date.now() / 1000);
  return Math.abs(currentTime - incomingTime) <= 300;
}

function safeCompare(expectedHex: string, providedHex: string): boolean {
  if (!expectedHex || !providedHex || expectedHex.length !== providedHex.length) {
    return false;
  }

  return timingSafeEqual(Buffer.from(expectedHex, 'utf8'), Buffer.from(providedHex, 'utf8'));
}

function verifySignatureV2(rawBody: string, secret: string, signature: string): boolean {
  const expected = createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');
  return safeCompare(expected, signature);
}

function verifySignatureSimple(payload: unknown, secret: string, signature: string): boolean {
  const body = (payload ?? {}) as Record<string, unknown>;

  // Didit's official blog documents: timestamp:session_id:status:webhook_type
  const canonicalBlog = [
    String(body.timestamp ?? ''),
    String(body.session_id ?? ''),
    String(body.status ?? ''),
    String(body.webhook_type ?? ''),
  ].join(':');

  const expectedBlog = createHmac('sha256', secret).update(canonicalBlog, 'utf8').digest('hex');
  if (safeCompare(expectedBlog, signature)) {
    return true;
  }

  // Didit's GitHub demo shows: session_id|status|created_at
  const canonicalDemo = [
    String(body.session_id ?? ''),
    String(body.status ?? ''),
    String(body.created_at ?? ''),
  ].join('|');

  const expectedDemo = createHmac('sha256', secret).update(canonicalDemo, 'utf8').digest('hex');
  return safeCompare(expectedDemo, signature);
}

function verifySignatureOriginal(rawBody: string, secret: string, signature: string): boolean {
  const expected = createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');
  return safeCompare(expected, signature);
}

function verifyWithSecret(
  input: Omit<VerifyDiditWebhookSignatureInput, 'webhookSecret' | 'webhookSecretFallback'> & {
    webhookSecret: string;
  },
): boolean {
  if (
    input.signatureV2 &&
    input.rawBody &&
    verifySignatureV2(input.rawBody, input.webhookSecret, input.signatureV2)
  ) {
    return true;
  }

  if (
    input.signatureSimple &&
    input.payload &&
    verifySignatureSimple(input.payload, input.webhookSecret, input.signatureSimple)
  ) {
    return true;
  }

  if (
    input.signature &&
    input.rawBody &&
    verifySignatureOriginal(input.rawBody, input.webhookSecret, input.signature)
  ) {
    return true;
  }

  return false;
}

export function verifyDiditWebhookSignature(input: VerifyDiditWebhookSignatureInput): boolean {
  if (!input.webhookSecret) {
    return false;
  }

  if (!isFreshTimestamp(input.timestampHeader)) {
    return false;
  }

  if (verifyWithSecret(input)) {
    return true;
  }

  if (input.webhookSecretFallback) {
    return verifyWithSecret({ ...input, webhookSecret: input.webhookSecretFallback });
  }

  return false;
}
