import { describe, expect, it } from 'vitest';

import { createApiApp } from '../../src/app';

describe('rides routes', () => {
  it('filters demo rides by origin and destination query params', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/rides?origin=Buenos%20Aires&destination=Santa%20Fe'),
    );

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      items: Array<{
        originCity: string;
        destinationCity: string;
        driverName?: string;
      }>;
      total: number;
    };

    expect(body.total).toBe(1);
    expect(body.items).toHaveLength(1);
    expect(body.items[0]).toMatchObject({
      originCity: 'Buenos Aires',
      destinationCity: 'Santa Fe',
      driverName: 'Cecilia Greirson',
    });
  });

  it('returns driver display names for every demo search result', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/rides?origin=Buenos%20Aires&destination=Pinamar'),
    );

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      items: Array<{
        destinationCity: string;
        driverName?: string;
      }>;
    };

    expect(body.items).toHaveLength(1);
    expect(body.items[0]).toMatchObject({
      destinationCity: 'Pinamar',
      driverName: 'Marcos Díaz',
    });
  });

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
