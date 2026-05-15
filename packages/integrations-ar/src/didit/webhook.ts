import { createHmac, timingSafeEqual } from 'node:crypto';

import type { VerifyDiditWebhookSignatureInput } from './types';

function shortenFloats(data: unknown): unknown {
  if (Array.isArray(data)) {
    return data.map(shortenFloats);
  }

  if (data && typeof data === 'object') {
    return Object.fromEntries(
      Object.entries(data).map(([key, value]) => [key, shortenFloats(value)]),
    );
  }

  if (typeof data === 'number' && Number.isFinite(data) && Number.isInteger(data)) {
    return Math.trunc(data);
  }

  return data;
}

function sortKeysRecursively(data: unknown): unknown {
  if (Array.isArray(data)) {
    return data.map(sortKeysRecursively);
  }

  if (data && typeof data === 'object') {
    const sorted = Object.keys(data as Record<string, unknown>)
      .sort()
      .reduce<Record<string, unknown>>((acc, key) => {
        acc[key] = sortKeysRecursively((data as Record<string, unknown>)[key]);
        return acc;
      }, {});

    return sorted;
  }

  return data;
}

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

function verifySignatureV2(payload: unknown, secret: string, signature: string): boolean {
  const processedData = shortenFloats(payload);
  const canonical = JSON.stringify(sortKeysRecursively(processedData));

  const expected = createHmac('sha256', secret).update(canonical, 'utf8').digest('hex');
  return safeCompare(expected, signature);
}

function verifySignatureSimple(payload: unknown, secret: string, signature: string): boolean {
  const body = (payload ?? {}) as Record<string, unknown>;
  const canonicalString = [
    String(body.timestamp ?? ''),
    String(body.session_id ?? ''),
    String(body.status ?? ''),
    String(body.webhook_type ?? ''),
  ].join(':');

  const expected = createHmac('sha256', secret).update(canonicalString, 'utf8').digest('hex');
  return safeCompare(expected, signature);
}

export function verifyDiditWebhookSignature(input: VerifyDiditWebhookSignatureInput): boolean {
  if (!input.webhookSecret) {
    return false;
  }

  if (!isFreshTimestamp(input.timestampHeader)) {
    return false;
  }

  if (
    input.signatureV2 &&
    verifySignatureV2(input.payload, input.webhookSecret, input.signatureV2)
  ) {
    return true;
  }

  if (
    input.signatureSimple &&
    verifySignatureSimple(input.payload, input.webhookSecret, input.signatureSimple)
  ) {
    return true;
  }

  return false;
}
