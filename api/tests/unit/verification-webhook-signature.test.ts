import { createHmac } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { verifyDiditWebhookSignature } from '@car/integrations-ar';

describe('didit webhook signature verification', () => {
  it('verifies with X-Signature-V2 using raw body', () => {
    const secret = 'didit-webhook-secret-test';
    const timestamp = String(Math.floor(Date.now() / 1000));
    const payload = {
      session_id: '11111111-2222-3333-4444-555555555555',
      status: 'Approved',
      webhook_type: 'status.updated',
      timestamp: Number(timestamp),
      created_at: Number(timestamp),
    };
    const rawBody = JSON.stringify(payload);
    const signatureV2 = createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');

    const verified = verifyDiditWebhookSignature({
      webhookSecret: secret,
      signatureV2,
      timestampHeader: timestamp,
      rawBody,
      payload,
    });

    expect(verified).toBe(true);
  });

  it('verifies with X-Signature-Simple (blog format: timestamp:session_id:status:webhook_type)', () => {
    const secret = 'didit-webhook-secret-test';
    const timestamp = String(Math.floor(Date.now() / 1000));
    const payload = {
      session_id: '11111111-2222-3333-4444-555555555555',
      status: 'Approved',
      webhook_type: 'status.updated',
      timestamp: Number(timestamp),
      created_at: Number(timestamp),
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

  it('verifies with X-Signature-Simple (demo format: session_id|status|created_at)', () => {
    const secret = 'didit-webhook-secret-test';
    const timestamp = String(Math.floor(Date.now() / 1000));
    const payload = {
      session_id: '11111111-2222-3333-4444-555555555555',
      status: 'Approved',
      webhook_type: 'status.updated',
      timestamp: Number(timestamp),
      created_at: Number(timestamp),
    };

    const canonicalSimple = `${payload.session_id}|${payload.status}|${payload.created_at}`;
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

  it('falls back to X-Signature using raw body', () => {
    const secret = 'didit-webhook-secret-test';
    const timestamp = String(Math.floor(Date.now() / 1000));
    const payload = {
      session_id: '11111111-2222-3333-4444-555555555555',
      status: 'Approved',
      webhook_type: 'status.updated',
      timestamp: Number(timestamp),
      created_at: Number(timestamp),
    };
    const rawBody = JSON.stringify(payload);
    const signature = createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');

    const verified = verifyDiditWebhookSignature({
      webhookSecret: secret,
      signature,
      timestampHeader: timestamp,
      rawBody,
      payload,
    });

    expect(verified).toBe(true);
  });

  it('verifies with fallback secret when primary fails', () => {
    const primarySecret = 'wrong-secret';
    const fallbackSecret = 'didit-webhook-secret-test';
    const timestamp = String(Math.floor(Date.now() / 1000));
    const payload = {
      session_id: '11111111-2222-3333-4444-555555555555',
      status: 'Approved',
      webhook_type: 'status.updated',
      timestamp: Number(timestamp),
      created_at: Number(timestamp),
    };
    const rawBody = JSON.stringify(payload);
    const signatureV2 = createHmac('sha256', fallbackSecret).update(rawBody, 'utf8').digest('hex');

    const verified = verifyDiditWebhookSignature({
      webhookSecret: primarySecret,
      webhookSecretFallback: fallbackSecret,
      signatureV2,
      timestampHeader: timestamp,
      rawBody,
      payload,
    });

    expect(verified).toBe(true);
  });

  it('rejects stale webhook timestamp', () => {
    const secret = 'didit-webhook-secret-test';
    const staleTimestamp = String(Math.floor(Date.now() / 1000) - 3600);
    const payload = {
      session_id: '11111111-2222-3333-4444-555555555555',
      status: 'Approved',
      webhook_type: 'status.updated',
      timestamp: Number(staleTimestamp),
      created_at: Number(staleTimestamp),
    };
    const rawBody = JSON.stringify(payload);

    const verified = verifyDiditWebhookSignature({
      webhookSecret: secret,
      signatureSimple: 'deadbeef',
      timestampHeader: staleTimestamp,
      rawBody,
      payload,
    });

    expect(verified).toBe(false);
  });
});
