import { afterEach, describe, expect, it, vi } from 'vitest';

import { createApiApp } from '../../src/app';

describe('rides routes', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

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
        vehicle?: {
          brand: string;
          model: string;
          year: number;
        };
      }>;
      total: number;
    };

    expect(body.total).toBeGreaterThanOrEqual(3);
    expect(body.items.length).toBeGreaterThanOrEqual(3);
    expect(body.items[0]).toMatchObject({
      originCity: 'Buenos Aires',
      destinationCity: 'Santa Fe',
      driverName: 'Cecilia Greirson',
      vehicle: {
        brand: 'Toyota',
        model: 'Corolla',
        year: 2019,
      },
    });
  });

  it('has at least three car options for each primary demo destination', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });
    const destinations = ['Pilar', 'Mar del Plata', 'Mar de Ajo', 'Rosario', 'Santa Fe'];

    for (const destination of destinations) {
      const searchParams = new URLSearchParams({
        origin: 'Buenos Aires',
        destination,
      });
      const response = await app.handle(new Request(`http://localhost/rides?${searchParams}`));

      expect(response.status).toBe(200);

      const body = (await response.json()) as {
        items: Array<{
          driverId?: string;
          driverName?: string;
          vehicle?: { brand: string; model: string; year: number };
        }>;
        total: number;
      };

      expect(body.total, destination).toBeGreaterThanOrEqual(3);
      expect(body.items.every((ride) => ride.driverId && ride.driverName && ride.vehicle)).toBe(
        true,
      );
    }
  });

  it('returns demo ride search results without waiting for OSRM route enrichment', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          setTimeout(() => {
            resolve(
              new Response(JSON.stringify({ routes: [] }), {
                headers: { 'content-type': 'application/json' },
                status: 200,
              }),
            );
          }, 1000);
        }),
    );
    const app = await createApiApp({ bootstrapDatabase: false });

    const startedAt = performance.now();
    const response = await app.handle(
      new Request('http://localhost/rides?origin=Buenos%20Aires&destination=Pinamar'),
    );
    const durationMs = performance.now() - startedAt;

    expect(response.status).toBe(200);
    expect(durationMs).toBeLessThan(500);

    const body = (await response.json()) as {
      items: Array<{
        destinationCity: string;
        routeCoordinates?: Array<{ latitude: number; longitude: number }>;
      }>;
    };

    expect(body.items).toHaveLength(1);
    expect(body.items[0]?.destinationCity).toBe('Pinamar');
    expect(body.items[0]?.routeCoordinates?.length).toBeGreaterThanOrEqual(2);
    expect(fetchSpy).not.toHaveBeenCalled();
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

  it('falls back to Buenos Aires demo rides for nearby search when the database is unavailable', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request(
        'http://localhost/rides/nearby?latitude=-34.6037&longitude=-58.3816&radiusMeters=50000&limit=10',
      ),
    );

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      items: Array<{
        originCity: string;
        destinationCity: string;
        distanceMeters: number;
        vehicle?: {
          brand: string;
          model: string;
          year: number;
        };
      }>;
      total: number;
    };

    expect(body.total).toBeGreaterThan(0);
    expect(body.items[0]?.originCity).toBe('Buenos Aires');
    expect(body.items[0]?.destinationCity).toBeTruthy();
    expect(body.items[0]?.distanceMeters).toBeGreaterThanOrEqual(0);
    expect(body.items[0]?.vehicle).toMatchObject({
      brand: 'Toyota',
      model: 'Corolla',
      year: 2019,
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
