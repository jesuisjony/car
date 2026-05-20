import { describe, expect, it } from 'vitest';

import { createApiApp } from '../../src/app';

describe('cities routes', () => {
  it('falls back to demo cities when database-backed search is unavailable', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(new Request('http://localhost/cities/search?q=bu&limit=8'));

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      items: Array<{
        name: string;
        countryCode: string;
      }>;
      total: number;
    };

    expect(body.total).toBeGreaterThan(0);
    expect(body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'Buenos Aires',
          countryCode: 'AR',
        }),
      ]),
    );
  });
});
