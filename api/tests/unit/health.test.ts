import { describe, expect, it } from 'vitest';

import { createApiApp } from '../../src/app';

describe('health route', () => {
  it('returns service health payload', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(new Request('http://localhost/health/'));
    const payload = (await response.json()) as {
      status: string;
      service: string;
    };

    expect(response.status).toBe(200);
    expect(payload.status).toBe('ok');
    expect(payload.service).toBe('api');
  });
});
