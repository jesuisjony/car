import { describe, expect, it } from 'vitest';

import { createApiApp } from '../../src/app';

describe('verification routes', () => {
  it('returns callback payload for Didit redirect', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request(
        'http://localhost/verification/kyc/callback?verificationSessionId=11111111-2222-3333-4444-555555555555&status=Approved',
      ),
    );

    const payload = (await response.json()) as {
      ok: boolean;
      provider: string;
      verificationSessionId: string;
      status: string;
    };

    expect(response.status).toBe(200);
    expect(payload.ok).toBe(true);
    expect(payload.provider).toBe('didit');
    expect(payload.verificationSessionId).toBe('11111111-2222-3333-4444-555555555555');
    expect(payload.status).toBe('Approved');
  });

  it('rejects webhook payload when signature is invalid', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/verification/kyc/webhooks/didit', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          session_id: '11111111-2222-3333-4444-555555555555',
          status: 'Approved',
          webhook_type: 'status.updated',
          timestamp: Math.floor(Date.now() / 1000),
        }),
      }),
    );

    expect(response.status).toBe(401);
  });

  it('requires authentication to start onboarding verification', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/verification/start', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          userId: '11111111-2222-3333-4444-555555555555',
          consentAccepted: true,
          consentVersion: 'v1',
          hasArgentineDriversLicense: true,
        }),
      }),
    );

    expect(response.status).toBe(401);
  });

  it('requires authentication to start driver background verification', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/verification/driver-background/start', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          userId: '11111111-2222-3333-4444-555555555555',
          consentAccepted: true,
          consentVersion: 'v1',
        }),
      }),
    );

    expect(response.status).toBe(401);
  });

  it('requires authentication to check canDrive', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/verification/can-drive/11111111-2222-3333-4444-555555555555'),
    );

    expect(response.status).toBe(401);
  });
});
