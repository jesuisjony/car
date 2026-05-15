import { describe, expect, it } from 'vitest';

import { createApiApp } from '../../src/app';

describe('payments routes', () => {
  it('requires auth to create a dLocal payment', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });
    const response = await app.handle(
      new Request('http://localhost/payments/create', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          bookingId: '11111111-2222-3333-4444-555555555555',
          payerDocument: '12345678',
        }),
      }),
    );

    expect(response.status).toBe(401);
  });

  it('requires auth to read payment history', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });
    const response = await app.handle(new Request('http://localhost/payments/history'));

    expect(response.status).toBe(401);
  });

  it('requires auth for internal payout release', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });
    const response = await app.handle(
      new Request(
        'http://localhost/payments/internal/payouts/11111111-2222-3333-4444-555555555555/release',
        {
          method: 'POST',
        },
      ),
    );

    expect(response.status).toBe(401);
  });
});
