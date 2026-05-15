import { describe, expect, it } from 'vitest';

import { createApiApp } from '../../src/app';

describe('notifications routes', () => {
  it('requires authentication for listing notifications', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(new Request('http://localhost/notifications'));

    expect(response.status).toBe(401);
  });

  it('requires authentication for marking notifications as read', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/notifications/mark-as-read', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          markAll: true,
        }),
      }),
    );

    expect(response.status).toBe(401);
  });

  it('requires authentication for reading notification preferences', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(new Request('http://localhost/notifications/preferences'));

    expect(response.status).toBe(401);
  });
});
