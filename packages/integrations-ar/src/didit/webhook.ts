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

/**
 * Didit canonical V2 signing pipeline:
 * 1. Parse JSON body
 * 2. shortenFloats: convert whole-number floats to integers
 * 3. sortKeys: recursively sort object keys lexicographically
 * 4. JSON.stringify with unescaped Unicode (default)
 * 5. HMAC-SHA256 over the canonical JSON string
 *
 * @see https://docs.didit.me/integration/webhooks
 */
function shortenFloats(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(shortenFloats);
  if (v && typeof v === 'object') {
    return Object.fromEntries(
      Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, shortenFloats(x)]),
    );
  }
  if (typeof v === 'number' && Number.isFinite(v) && v % 1 === 0) {
    return Math.trunc(v);
  }
  return v;
}

function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === 'object') {
    return Object.keys(v as object)
      .sort()
      .reduce<Record<string, unknown>>((acc, k) => {
        acc[k] = sortKeys((v as Record<string, unknown>)[k]);
        return acc;
      }, {});
  }
  return v;
}

function buildCanonicalJson(payload: unknown): string {
  return JSON.stringify(sortKeys(shortenFloats(payload)));
}

function verifySignatureV2(payload: unknown, secret: string, signature: string): boolean {
  const canonical = buildCanonicalJson(payload);
  const expected = createHmac('sha256', secret).update(canonical, 'utf8').digest('hex');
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
    input.payload &&
    verifySignatureV2(input.payload, input.webhookSecret, input.signatureV2)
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
