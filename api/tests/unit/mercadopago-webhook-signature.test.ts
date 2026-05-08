import { createHmac } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { verifyMercadoPagoWebhookSignature } from '@car/integrations-ar';

describe('mercado pago webhook signature verification', () => {
  it('accepts a valid signature', () => {
    const secret = 'mp-webhook-secret-test';
    const requestId = 'request-abc-123';
    const ts = String(Math.floor(Date.now() / 1000));
    const payload = {
      action: 'payment.updated',
      data: {
        id: '987654321',
      },
    };

    const manifest = `id:${payload.data.id};request-id:${requestId};ts:${ts};`;
    const signature = createHmac('sha256', secret).update(manifest, 'utf8').digest('hex');

    const verified = verifyMercadoPagoWebhookSignature({
      webhookSecret: secret,
      signatureHeader: `ts=${ts},v1=${signature}`,
      requestId,
      payload,
    });

    expect(verified).toBe(true);
  });

  it('rejects when payload data id is missing', () => {
    const verified = verifyMercadoPagoWebhookSignature({
      webhookSecret: 'mp-webhook-secret-test',
      signatureHeader: 'ts=1714910000,v1=deadbeef',
      requestId: 'request-abc-123',
      payload: {
        action: 'payment.updated',
      },
    });

    expect(verified).toBe(false);
  });

  it('rejects invalid signatures', () => {
    const verified = verifyMercadoPagoWebhookSignature({
      webhookSecret: 'mp-webhook-secret-test',
      signatureHeader: 'ts=1714910000,v1=invalid-signature',
      requestId: 'request-abc-123',
      payload: {
        data: {
          id: '987654321',
        },
      },
    });

    expect(verified).toBe(false);
  });
});
