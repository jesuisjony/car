import { describe, expect, it } from 'vitest';

import { createApiApp } from '../../src/app';

describe('rides routes', () => {
  it('requires authentication to publish rides', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/rides', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          originCity: 'Rosario',
          destinationCity: 'Cordoba',
          departureAt: new Date().toISOString(),
          seatPriceArsCents: 15000,
          availableSeats: 3,
          luggageCapacity: {
            small: 1,
            medium: 1,
            large: 0,
          },
        }),
      }),
    );

    expect(response.status).toBe(401);
  });
});
