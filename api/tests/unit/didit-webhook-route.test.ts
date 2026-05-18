import { createHmac } from 'node:crypto';

import { Elysia } from 'elysia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as VerificationServiceModule from '../../src/modules/verification/service';

const processDiditWebhook = vi.fn();
const getSession = vi.fn();

vi.mock('../../src/lib/analytics', () => ({
  captureApiEvent: vi.fn(),
  captureApiException: vi.fn(),
  getApiBooleanFeatureFlag: vi.fn(),
}));

vi.mock('../../src/modules/auth/better-auth', () => ({
  auth: {
    api: {
      getSession,
    },
  },
}));

vi.mock('../../src/modules/verification/service', async () => {
  const actual = await vi.importActual<typeof VerificationServiceModule>(
    '../../src/modules/verification/service',
  );

  return {
    ...actual,
    processDiditWebhook,
  };
});

function shortenFloats(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(shortenFloats);
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [
        key,
        shortenFloats(item),
      ]),
    );
  }

  if (typeof value === 'number' && Number.isFinite(value) && value % 1 === 0) {
    return Math.trunc(value);
  }

  return value;
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortKeys);
  }

  if (value && typeof value === 'object') {
    return Object.keys(value as object)
      .sort()
      .reduce<Record<string, unknown>>((accumulator, key) => {
        accumulator[key] = sortKeys((value as Record<string, unknown>)[key]);
        return accumulator;
      }, {});
  }

  return value;
}

function buildCanonicalJson(payload: unknown): string {
  return JSON.stringify(sortKeys(shortenFloats(payload)));
}

describe('Didit webhook route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    processDiditWebhook.mockResolvedValue({
      processed: true,
      sessionId: '11111111-2222-3333-4444-555555555555',
    });
    getSession.mockResolvedValue(null);
  });

  it('accepts a valid X-Signature-V2 webhook and forwards the payload for processing', async () => {
    const timestamp = String(Math.floor(Date.now() / 1000));
    const payload = {
      session_id: '11111111-2222-3333-4444-555555555555',
      status: 'Approved',
      webhook_type: 'status.updated',
      timestamp: Number(timestamp),
      created_at: Number(timestamp),
    };
    const signatureV2 = createHmac('sha256', 'didit-webhook-secret-test')
      .update(buildCanonicalJson(payload), 'utf8')
      .digest('hex');

    const { verificationRoutes } = await import('../../src/modules/verification/routes');
    const app = new Elysia().use(verificationRoutes);

    const response = await app.handle(
      new Request('http://localhost/verification/kyc/webhooks/didit', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-signature-v2': signatureV2,
          'x-timestamp': timestamp,
          'x-didit-test-webhook': 'true',
        },
        body: JSON.stringify(payload),
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      ok: true,
      processed: true,
      sessionId: payload.session_id,
    });
    expect(processDiditWebhook).toHaveBeenCalledWith(payload, true);
  });
});
