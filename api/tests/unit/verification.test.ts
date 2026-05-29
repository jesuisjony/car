import { beforeEach, describe, expect, it } from 'vitest';

import { createApiApp } from '../../src/app';
import { clearRateLimitStateForTests } from '../../src/lib/rate-limit';

describe('verification routes', () => {
  beforeEach(() => {
    clearRateLimitStateForTests();
  });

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

  it('requires authentication to start Mercado Pago identity validation', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/verification/mercadopago/start', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          userId: '11111111-2222-3333-4444-555555555555',
          dni: '12345678',
        }),
      }),
    );

    expect(response.status).toBe(401);
  });

  it('returns a browser page for incomplete Mercado Pago callbacks', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/verification/mercadopago/callback?state=missing-code'),
    );
    const body = await response.text();

    expect(response.status).toBe(400);
    expect(response.headers.get('content-type')).toContain('text/html');
    expect(body).toContain('La autorización de Mercado Pago no se completó');
  });

  it('rate limits Mercado Pago callbacks by client IP', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });
    let response = new Response();

    for (let index = 0; index < 31; index += 1) {
      response = await app.handle(
        new Request('http://localhost/verification/mercadopago/callback?state=missing-code', {
          headers: {
            'x-forwarded-for': '203.0.113.10',
          },
        }),
      );
    }

    expect(response.status).toBe(429);
    const body = await response.text();
    expect(response.headers.get('content-type')).toContain('text/html');
    expect(body).toContain('Demasiados intentos de verificación');
  });

  it('requires authentication to join the KYC waitlist', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/verification/kyc-waitlist', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          userId: '11111111-2222-3333-4444-555555555555',
          source: 'didit_capacity',
          reason: 'didit_monthly_capacity',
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
