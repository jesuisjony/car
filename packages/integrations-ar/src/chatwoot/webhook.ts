import { createHmac, timingSafeEqual } from 'node:crypto';

import type { VerifyChatwootWebhookSignatureInput } from './types';

function safeCompare(expectedHex: string, providedHex: string): boolean {
  if (!expectedHex || !providedHex || expectedHex.length !== providedHex.length) {
    return false;
  }

  return timingSafeEqual(Buffer.from(expectedHex, 'utf8'), Buffer.from(providedHex, 'utf8'));
}

function normalizeSignatureHeader(signatureHeader: string): string {
  const trimmed = signatureHeader.trim();

  if (trimmed.startsWith('sha256=')) {
    return trimmed.slice('sha256='.length);
  }

  return trimmed;
}

export function verifyChatwootWebhookSignature(
  input: VerifyChatwootWebhookSignatureInput,
): boolean {
  if (!input.webhookSecret || !input.signatureHeader || !input.rawBody) {
    return false;
  }

  const expected = createHmac('sha256', input.webhookSecret)
    .update(input.rawBody, 'utf8')
    .digest('hex');
  const provided = normalizeSignatureHeader(input.signatureHeader);
  return safeCompare(expected, provided);
}

export function buildChatwootIdentifierHash(input: {
  identifier: string;
  hmacToken: string;
}): string {
  return createHmac('sha256', input.hmacToken).update(input.identifier, 'utf8').digest('hex');
}
