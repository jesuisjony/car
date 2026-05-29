import { afterEach, describe, expect, it, vi } from 'vitest';

import { createApiApp } from '../../src/app';
import { demoTrips } from '../../src/fixtures/demo-data';

describe('trips routes', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('filters demo trips by origin and destination query params', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/trips?origin=Buenos%20Aires&destination=Santa%20Fe'),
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

  it('exposes car trip offers through the trip API', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/trips?origin=Buenos%20Aires&destination=Santa%20Fe'),
    );

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      items: Array<{
        originCity: string;
        destinationCity: string;
      }>;
      total: number;
    };

    expect(body.total).toBeGreaterThanOrEqual(3);
    expect(body.items[0]).toMatchObject({
      originCity: 'Buenos Aires',
      destinationCity: 'Santa Fe',
    });
  });

  it('returns public car trip details through the trip API', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(new Request('http://localhost/trips/trip-1'));

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      trip: {
        id: string;
        originCity: string;
        destinationCity: string;
      };
    };

    expect(body.trip).toMatchObject({
      id: 'trip-1',
      originCity: 'Buenos Aires',
      destinationCity: 'La Plata',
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
      const response = await app.handle(new Request(`http://localhost/trips?${searchParams}`));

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
      expect(body.items.every((trip) => trip.driverId && trip.driverName && trip.vehicle)).toBe(
        true,
      );
    }
  });

  it('returns demo trip search results without waiting for OSRM route enrichment', async () => {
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
      new Request('http://localhost/trips?origin=Buenos%20Aires&destination=Pinamar'),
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
      new Request('http://localhost/trips?origin=Buenos%20Aires&destination=Pinamar'),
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

  it('returns backend duration for every demo search result', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(new Request('http://localhost/trips?origin=Buenos%20Aires'));

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      items: Array<{
        id: string;
        duration?: string;
      }>;
    };

    expect(body.items.length).toBeGreaterThan(0);
    expect(body.items.every((trip) => trip.duration && trip.duration !== '20 min')).toBe(true);
  });

  it('does not return fully booked demo trips in route search results', async () => {
    const pinamarTrip = demoTrips.find((trip) => trip.id === 'trip-7');
    const originalAvailableSeats = pinamarTrip?.availableSeats;

    expect(pinamarTrip).toBeDefined();
    pinamarTrip!.availableSeats = 0;

    try {
      const app = await createApiApp({ bootstrapDatabase: false });

      const response = await app.handle(
        new Request('http://localhost/trips?origin=Buenos%20Aires&destination=Pinamar'),
      );

      expect(response.status).toBe(200);

      const body = (await response.json()) as {
        items: Array<{ id: string; availableSeats: number }>;
        total: number;
      };

      expect(body.items).toEqual([]);
      expect(body.total).toBe(0);
    } finally {
      pinamarTrip!.availableSeats = originalAvailableSeats ?? 2;
    }
  });

  it('falls back to Buenos Aires demo trips for nearby search when the database is unavailable', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request(
        'http://localhost/trips/nearby?latitude=-34.6037&longitude=-58.3816&radiusMeters=50000&limit=10',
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

  it('exposes nearby discovery through the trip API', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request(
        'http://localhost/trips/nearby?latitude=-34.6037&longitude=-58.3816&radiusMeters=50000&limit=10',
      ),
    );

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      items: Array<{
        originCity: string;
        distanceMeters: number;
      }>;
      total: number;
    };

    expect(body.total).toBeGreaterThan(0);
    expect(body.items[0]?.originCity).toBe('Buenos Aires');
    expect(body.items[0]?.distanceMeters).toBeGreaterThanOrEqual(0);
  });

  it('does not return fully booked demo trips in nearby discovery results', async () => {
    const nearbyTrip = demoTrips.find((trip) => trip.id === 'trip-1');
    const originalAvailableSeats = nearbyTrip?.availableSeats;

    expect(nearbyTrip).toBeDefined();
    nearbyTrip!.availableSeats = 0;

    try {
      const app = await createApiApp({ bootstrapDatabase: false });

      const response = await app.handle(
        new Request(
          'http://localhost/trips/nearby?latitude=-34.6037&longitude=-58.3816&radiusMeters=50000&limit=10',
        ),
      );

      expect(response.status).toBe(200);

      const body = (await response.json()) as {
        items: Array<{ id: string; availableSeats: number }>;
      };

      expect(body.items.some((trip) => trip.id === nearbyTrip!.id)).toBe(false);
      expect(body.items.every((trip) => trip.availableSeats > 0)).toBe(true);
    } finally {
      nearbyTrip!.availableSeats = originalAvailableSeats ?? 1;
    }
  });

  it('requires authentication to publish trips through the trip API', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/trips/offers', {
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

  it('keeps POST /trips on the legacy detailed trip payload instead of duck-typing offers', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/trips', {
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
