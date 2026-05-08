import { createHmac } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { verifyDiditWebhookSignature } from '@car/integrations-ar';

function sortKeysRecursively(data: unknown): unknown {
  if (Array.isArray(data)) {
    return data.map(sortKeysRecursively);
  }

  if (data && typeof data === 'object') {
    return Object.keys(data as Record<string, unknown>)
      .sort()
      .reduce<Record<string, unknown>>((acc, key) => {
        acc[key] = sortKeysRecursively((data as Record<string, unknown>)[key]);
        return acc;
      }, {});
  }

  return data;
}

describe('didit webhook signature verification', () => {
  it('verifies with X-Signature-V2', () => {
    const secret = 'didit-webhook-secret-test';
    const timestamp = String(Math.floor(Date.now() / 1000));
    const payload = {
      session_id: '11111111-2222-3333-4444-555555555555',
      status: 'Approved',
      webhook_type: 'status.updated',
      timestamp: Number(timestamp),
    };

    const canonical = JSON.stringify(sortKeysRecursively(payload));
    const signatureV2 = createHmac('sha256', secret).update(canonical, 'utf8').digest('hex');

    const verified = verifyDiditWebhookSignature({
      webhookSecret: secret,
      signatureV2,
      timestampHeader: timestamp,
      payload,
    });

    expect(verified).toBe(true);
  });

  it('falls back to X-Signature-Simple', () => {
    const secret = 'didit-webhook-secret-test';
    const timestamp = String(Math.floor(Date.now() / 1000));
    const payload = {
      session_id: '11111111-2222-3333-4444-555555555555',
      status: 'Approved',
      webhook_type: 'status.updated',
      timestamp: Number(timestamp),
    };

    const canonicalSimple = `${payload.timestamp}:${payload.session_id}:${payload.status}:${payload.webhook_type}`;
    const signatureSimple = createHmac('sha256', secret)
      .update(canonicalSimple, 'utf8')
      .digest('hex');

    const verified = verifyDiditWebhookSignature({
      webhookSecret: secret,
      signatureSimple,
      timestampHeader: timestamp,
      payload,
    });

    expect(verified).toBe(true);
  });

  it('rejects stale webhook timestamp', () => {
    const secret = 'didit-webhook-secret-test';
    const staleTimestamp = String(Math.floor(Date.now() / 1000) - 3600);

    const verified = verifyDiditWebhookSignature({
      webhookSecret: secret,
      signatureSimple: 'deadbeef',
      timestampHeader: staleTimestamp,
      payload: {
        session_id: '11111111-2222-3333-4444-555555555555',
        status: 'Approved',
        webhook_type: 'status.updated',
        timestamp: Number(staleTimestamp),
      },
    });

    expect(verified).toBe(false);
  });
});
