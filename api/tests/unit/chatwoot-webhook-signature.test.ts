import { createHmac } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { buildChatwootIdentifierHash, verifyChatwootWebhookSignature } from '@car/integrations';

describe('chatwoot webhook signature helper', () => {
  it('verifies a valid signature header', () => {
    const rawBody = JSON.stringify({ event: 'message_created', id: 10 });
    const webhookSecret = 'chatwoot-secret';
    const signature = createHmac('sha256', webhookSecret).update(rawBody, 'utf8').digest('hex');

    const verified = verifyChatwootWebhookSignature({
      webhookSecret,
      rawBody,
      signatureHeader: `sha256=${signature}`,
    });

    expect(verified).toBe(true);
  });

  it('rejects an invalid signature header', () => {
    const verified = verifyChatwootWebhookSignature({
      webhookSecret: 'chatwoot-secret',
      rawBody: JSON.stringify({ event: 'message_created' }),
      signatureHeader: 'sha256=invalid',
    });

    expect(verified).toBe(false);
  });
});

describe('chatwoot identifier hash helper', () => {
  it('builds deterministic hmac hash', () => {
    const hash = buildChatwootIdentifierHash({
      identifier: 'user-123',
      hmacToken: 'client-hmac-token',
    });

    expect(hash).toBe(
      createHmac('sha256', 'client-hmac-token').update('user-123', 'utf8').digest('hex'),
    );
  });
});
