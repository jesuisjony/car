import { Elysia } from 'elysia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const getApiBooleanFeatureFlag = vi.fn();
const handleDlocalWebhook = vi.fn();
const getSession = vi.fn();

vi.mock('@car/integrations', () => ({
  verifyMercadoPagoWebhookSignature: vi.fn(() => true),
}));

vi.mock('../../src/lib/analytics', () => ({
  captureApiEvent: vi.fn(),
  getApiBooleanFeatureFlag,
}));

vi.mock('../../src/modules/auth/better-auth', () => ({
  auth: {
    api: {
      getSession,
    },
  },
}));

vi.mock('../../src/modules/payments/dlocal.webhook.handler', () => ({
  handleDlocalWebhook,
}));

describe('dLocal webhook route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getApiBooleanFeatureFlag.mockResolvedValue(true);
    handleDlocalWebhook.mockResolvedValue({ ok: true, duplicate: false });
    getSession.mockResolvedValue(null);
  });

  it('passes raw webhook input to the handler and returns success', async () => {
    const { dlocalWebhooksRoutes } = await import('../../src/modules/payments/routes');
    const app = new Elysia().use(dlocalWebhooksRoutes);
    const rawBody = JSON.stringify({
      id: 'PAY-123',
      order_id: 'booking_123',
      status: 'PAID',
    });

    const response = await app.handle(
      new Request('http://localhost/webhooks/dlocal', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: 'V2-HMAC-SHA256, Signature: test',
          'x-date': '2026-05-18T12:00:00.000Z',
        },
        body: rawBody,
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      ok: true,
      provider: 'dlocal',
      duplicate: false,
    });
    expect(getApiBooleanFeatureFlag).toHaveBeenCalledWith(
      'enableDlocalPayments',
      'payments-webhook-dlocal',
    );
    expect(handleDlocalWebhook).toHaveBeenCalledWith({
      rawBody,
      authorizationHeader: 'V2-HMAC-SHA256, Signature: test',
      xDate: '2026-05-18T12:00:00.000Z',
    });
  });

  it('returns 503 when dLocal payments are disabled', async () => {
    getApiBooleanFeatureFlag.mockResolvedValue(false);

    const { dlocalWebhooksRoutes } = await import('../../src/modules/payments/routes');
    const app = new Elysia().use(dlocalWebhooksRoutes);

    const response = await app.handle(
      new Request('http://localhost/webhooks/dlocal', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({ id: 'PAY-123', status: 'PAID' }),
      }),
    );

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      message: 'dLocal payments are temporarily disabled',
    });
    expect(handleDlocalWebhook).not.toHaveBeenCalled();
  });
});
