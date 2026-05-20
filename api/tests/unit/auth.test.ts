import { describe, expect, it } from 'vitest';

import { createApiApp } from '../../src/app';

describe('auth routes', () => {
  it('issues access and refresh tokens on login', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/auth/login', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'password123',
        }),
      }),
    );

    const payload = (await response.json()) as {
      user: { id: string; email: string };
      session: { id: string; userId: string };
    };

    expect(response.status).toBe(200);
    expect(payload.user.email).toBe('test@example.com');
    expect(payload.session.id.length).toBeGreaterThan(0);
    expect(payload.session.userId).toBe(payload.user.id);
  });

  it('returns unauthorized when refresh is called without an active session', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const refreshResponse = await app.handle(
      new Request('http://localhost/auth/refresh', {
        method: 'POST',
      }),
    );

    expect(refreshResponse.status).toBe(401);
  });

  it('requires authentication for sending email verification OTP', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/auth/email/send-otp', {
        method: 'POST',
      }),
    );

    expect(response.status).toBe(401);
  });

  it('exposes supported phone countries for auth screens', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(new Request('http://localhost/auth/phone/countries'));
    const payload = (await response.json()) as {
      defaultCountry: string;
      countries: Array<{
        code: string;
        dialCode: string;
        example: string;
        label: string;
      }>;
    };

    expect(response.status).toBe(200);
    expect(payload.defaultCountry).toBe('AR');
    expect(payload.countries.length).toBeGreaterThan(200);
    expect(payload.countries[0]).toMatchObject({
      code: 'AR',
      dialCode: '+54',
      label: 'Argentina',
    });
    expect(payload.countries.some((country) => country.code === 'US')).toBe(true);
  });

  it('requires authentication for verifying email verification OTP', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/auth/email/verify-otp', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          code: '123456',
        }),
      }),
    );

    expect(response.status).toBe(401);
  });
});
