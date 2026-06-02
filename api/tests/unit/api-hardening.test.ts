import { describe, expect, it } from 'vitest';
import type { DatabaseMetadata } from '@adminjs/sql';

import { createApiApp } from '../../src/app';
import { buildKycResources } from '../../src/modules/admin/resources/kyc';

function mockDatabaseMetadata(): DatabaseMetadata {
  return {
    table: (name: string) => ({ name }),
  } as unknown as DatabaseMetadata;
}

describe('API hardening coverage', () => {
  it('propagates request IDs on healthy responses', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/health', {
        headers: {
          'x-request-id': 'qa-request-id',
        },
      }),
    );

    await expect(response.json()).resolves.toMatchObject({
      status: 'ok',
      service: 'api',
    });
    expect(response.status).toBe(200);
    expect(response.headers.get('x-request-id')).toBe('qa-request-id');
  });

  it('returns structured errors with generated request IDs at API boundaries', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/auth/login', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          email: 'not-an-email',
          password: 'short',
        }),
      }),
    );

    const payload = (await response.json()) as {
      code?: string;
      message?: string;
      requestId?: string;
      issues?: unknown;
    };

    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(payload.code).toBeDefined();
    expect(payload.message).toBeDefined();
    expect(payload.requestId).toBe(response.headers.get('x-request-id'));
    expect(payload.requestId).toMatch(/[0-9a-f-]{36}/);
  });

  it('smoke-tests protected server modules without bypassing auth', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });
    const endpoints = [
      '/payments/wallet',
      '/chat/threads',
      '/notifications',
      '/verification/start',
      '/trips/dropoff-address/search?q=retiro',
    ];

    for (const endpoint of endpoints) {
      const response = await app.handle(
        new Request(`http://localhost${endpoint}`, {
          method: endpoint === '/verification/start' ? 'POST' : 'GET',
          headers: {
            'content-type': 'application/json',
          },
          body:
            endpoint === '/verification/start'
              ? JSON.stringify({
                  userId: '11111111-2222-3333-4444-555555555555',
                  consentAccepted: true,
                  consentVersion: 'v1',
                  hasArgentineDriversLicense: true,
                })
              : undefined,
        }),
      );

      await expect(response.json()).resolves.toMatchObject({
        code: 'UNAUTHORIZED',
        message: 'Unauthorized',
      });
      expect(response.status).toBe(401);
      expect(response.headers.get('x-request-id')).toBeTruthy();
    }
  });

  it('keeps public trip listing available for smoke checks', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(new Request('http://localhost/trips'));
    const payload = (await response.json()) as { items?: unknown[] };

    expect(response.status).toBe(200);
    expect(Array.isArray(payload.items)).toBe(true);
    expect(response.headers.get('x-request-id')).toBeTruthy();
  });

  it('wires manual KYC admin resources and hides sensitive evidence fields', () => {
    const resources = buildKycResources(mockDatabaseMetadata());
    const byId = new Map(resources.map((entry) => [entry.options.id, entry.options]));

    expect(byId.get('userVerifications')?.actions).toMatchObject({
      approveVerification: expect.any(Object),
      rejectVerification: expect.any(Object),
    });
    expect(byId.get('driverDocuments')?.actions).toMatchObject({
      approveDocument: expect.any(Object),
      rejectDocument: expect.any(Object),
    });
    expect(byId.get('driverDocuments')?.properties).toMatchObject({
      license_number: { isVisible: false },
      license_number_encrypted: { isVisible: false },
      license_number_hash: { isVisible: false },
      front_evidence_url: { isVisible: false },
      back_evidence_url: { isVisible: false },
      selfie_evidence_url: { isVisible: false },
    });
    expect(byId.get('manualVerifications')).toMatchObject({
      editProperties: ['kind', 'status', 'notes'],
      actions: {
        list: expect.any(Object),
        show: expect.any(Object),
        edit: expect.any(Object),
      },
    });
  });
});
