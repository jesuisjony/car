import { describe, expect, it } from 'vitest';

import { createApiApp } from '../../src/app';

describe('car catalog routes', () => {
  it('requires make or makeId on models endpoint', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(new Request('http://localhost/car-catalog/models'));
    const payload = (await response.json()) as { message: string };

    expect(response.status).toBe(400);
    expect(payload.message).toContain('makeId or make');
  });
});
