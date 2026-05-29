import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createApiApp } from '../../src/app';
import { sql } from '../../src/lib/db';

const shouldRun = process.env.RUN_DB_TESTS === '1';
const maybeDescribe = shouldRun ? describe : describe.skip;

maybeDescribe('trips nearby (PostGIS integration)', () => {
  let persistedTripId: string;
  let dbReady = false;

  async function cleanupIntegrationRows(): Promise<void> {
    if (!dbReady) {
      return;
    }

    const [{ hasTrips }] = await sql<[{ hasTrips: boolean }]>`
      SELECT to_regclass('public.trips') IS NOT NULL AS "hasTrips"
    `;
    const [{ hasUsers }] = await sql<[{ hasUsers: boolean }]>`
      SELECT to_regclass('public.users') IS NOT NULL AS "hasUsers"
    `;

    if (hasTrips) {
      await sql`DELETE FROM trips WHERE pickup_point_name = 'Rosario' AND dropoff_point_name = 'Cordoba'`;
      await sql`
        DELETE FROM trips
        WHERE pickup_point_name = 'Persisted Test Origin'
          AND dropoff_point_name = 'Persisted Test Destination'
      `;
    }

    if (hasUsers) {
      await sql`
        DELETE FROM users
        WHERE email IN (
          'driver.integration@example.com',
          'driver.persisted-offer@example.com'
        )
      `;
    }
  }

  beforeAll(async () => {
    try {
      await createApiApp({ bootstrapDatabase: true });
      dbReady = true;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      if (message.includes('postgis.control') || message.includes('extension "postgis"')) {
        dbReady = false;
        return;
      }

      throw error;
    }

    await sql`DELETE FROM trip_participants`;
    await cleanupIntegrationRows();

    const insertedUsers = await sql<{ id: string }[]>`
      INSERT INTO users (full_name, email, verification_status, verification_level)
      VALUES ('Integration Driver', 'driver.integration@example.com', 'driver_license_verified', 'driver_license_verified')
      RETURNING id::text
    `;

    const driverId = insertedUsers[0]?.id;
    if (!driverId) {
      throw new Error('Could not insert integration test user');
    }

    await sql`
      INSERT INTO trips (
        driver_user_id,
        pickup_point_name,
        pickup_point_latitude,
        pickup_point_longitude,
        pickup_point_geom,
        dropoff_point_name,
        dropoff_point_latitude,
        dropoff_point_longitude,
        dropoff_point_geom,
        route_geom,
        route_polyline,
        route_distance_meters,
        route_duration_seconds,
        departure_at,
        available_seats,
        smoking_allowed,
        children_allowed,
        pets_allowed,
        seat_price_ars_cents
      ) VALUES (
        ${driverId}::uuid,
        'Rosario',
        -32.9442,
        -60.6505,
        ST_SetSRID(ST_MakePoint(-60.6505, -32.9442), 4326)::geography,
        'Cordoba',
        -31.4201,
        -64.1888,
        ST_SetSRID(ST_MakePoint(-64.1888, -31.4201), 4326)::geography,
        ST_SetSRID(ST_MakeLine(
          ST_MakePoint(-60.6505, -32.9442),
          ST_MakePoint(-64.1888, -31.4201)
        ), 4326),
        '_p~iF~ps|U_ulLnnqC',
        420000,
        14400,
        now() + interval '1 day',
        3,
        true,
        true,
        true,
        18000
      )
    `;

    const persistedDriverRows = await sql<{ id: string }[]>`
      INSERT INTO users (full_name, email, verification_status, verification_level)
      VALUES (
        'Persisted Offer Driver',
        'driver.persisted-offer@example.com',
        'driver_license_verified',
        'driver_license_verified'
      )
      RETURNING id::text
    `;
    const persistedDriverId = persistedDriverRows[0]?.id;

    if (!persistedDriverId) {
      throw new Error('Could not insert persisted offer test user');
    }

    const persistedTripRows = await sql<{ id: string }[]>`
      INSERT INTO trips (
        driver_user_id,
        pickup_point_name,
        pickup_point_latitude,
        pickup_point_longitude,
        pickup_point_geom,
        dropoff_point_name,
        dropoff_point_latitude,
        dropoff_point_longitude,
        dropoff_point_geom,
        route_geom,
        route_polyline,
        route_distance_meters,
        route_duration_seconds,
        departure_at,
        available_seats,
        smoking_allowed,
        children_allowed,
        pets_allowed,
        seat_price_ars_cents
      ) VALUES (
        ${persistedDriverId}::uuid,
        'Persisted Test Origin',
        -34.6037,
        -58.3816,
        ST_SetSRID(ST_MakePoint(-58.3816, -34.6037), 4326)::geography,
        'Persisted Test Destination',
        -34.9205,
        -57.9536,
        ST_SetSRID(ST_MakePoint(-57.9536, -34.9205), 4326)::geography,
        ST_SetSRID(ST_MakeLine(
          ST_MakePoint(-58.3816, -34.6037),
          ST_MakePoint(-57.9536, -34.9205)
        ), 4326),
        '_p~iF~ps|U_ulLnnqC',
        60000,
        3900,
        now() + interval '2 days',
        2,
        false,
        true,
        false,
        125000
      )
      RETURNING id::text
    `;
    const persistedTrip = persistedTripRows[0];

    if (!persistedTrip) {
      throw new Error('Could not insert persisted offer test trip');
    }

    persistedTripId = persistedTrip.id;
  });

  afterAll(async () => {
    await cleanupIntegrationRows();
  });

  it('returns nearby trips ordered by distance', async () => {
    if (!dbReady) {
      return;
    }

    const app = await createApiApp({ bootstrapDatabase: true });

    const response = await app.handle(
      new Request(
        'http://localhost/trips/nearby?latitude=-32.9442&longitude=-60.6505&radiusMeters=100000&limit=10',
      ),
    );

    const payload = (await response.json()) as {
      items: Array<{ id: string; originCity: string; distanceMeters: number }>;
      total: number;
    };

    expect(response.status).toBe(200);
    expect(payload.total).toBeGreaterThanOrEqual(1);
    expect(payload.items[0]?.originCity).toBe('Rosario');
    expect(payload.items[0]?.distanceMeters).toBeGreaterThanOrEqual(0);
  });

  it('lists persisted trip offers without demo vehicle leakage in production mode', async () => {
    if (!dbReady) {
      return;
    }

    const previousNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';

    try {
      const app = await createApiApp({ bootstrapDatabase: true });

      const response = await app.handle(
        new Request(
          'http://localhost/trips?origin=Persisted%20Test%20Origin&destination=Persisted%20Test%20Destination',
        ),
      );

      const payload = (await response.json()) as {
        items: Array<{
          id: string;
          originCity: string;
          destinationCity: string;
          driverName?: string;
          vehicle?: unknown;
        }>;
        total: number;
      };

      expect(response.status).toBe(200);
      expect(payload.total).toBe(1);
      expect(payload.items[0]).toMatchObject({
        id: persistedTripId,
        originCity: 'Persisted Test Origin',
        destinationCity: 'Persisted Test Destination',
        driverName: 'Persisted Offer Driver',
      });
      expect(payload.items[0]?.vehicle).toBeUndefined();
    } finally {
      process.env.NODE_ENV = previousNodeEnv;
    }
  });

  it('returns persisted public offer details in production mode', async () => {
    if (!dbReady) {
      return;
    }

    const previousNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';

    try {
      const app = await createApiApp({ bootstrapDatabase: true });

      const response = await app.handle(new Request(`http://localhost/trips/${persistedTripId}`));
      const payload = (await response.json()) as {
        trip: {
          id: string;
          originCity: string;
          destinationCity: string;
          vehicle?: unknown;
        };
      };

      expect(response.status).toBe(200);
      expect(payload.trip).toMatchObject({
        id: persistedTripId,
        originCity: 'Persisted Test Origin',
        destinationCity: 'Persisted Test Destination',
      });
      expect(payload.trip.vehicle).toBeUndefined();
    } finally {
      process.env.NODE_ENV = previousNodeEnv;
    }
  });
});
