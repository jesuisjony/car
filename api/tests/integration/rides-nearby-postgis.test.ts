import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createApiApp } from '../../src/app';
import { sql } from '../../src/lib/db';

const shouldRun = process.env.RUN_DB_TESTS === '1';
const maybeDescribe = shouldRun ? describe : describe.skip;

maybeDescribe('rides nearby (PostGIS integration)', () => {
  beforeAll(async () => {
    await sql`CREATE EXTENSION IF NOT EXISTS postgis`;

    await sql`
      CREATE TABLE IF NOT EXISTS users (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        full_name varchar(120) NOT NULL,
        email varchar(120) NOT NULL UNIQUE,
        dni varchar(32),
        trust_score integer NOT NULL DEFAULT 0,
        verification_status varchar(40) NOT NULL DEFAULT 'unverified',
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS rides (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        driver_user_id uuid NOT NULL REFERENCES users(id),
        origin_city varchar(80) NOT NULL,
        destination_city varchar(80) NOT NULL,
        origin_geom geography(Point,4326) NOT NULL,
        destination_geom geography(Point,4326) NOT NULL,
        departure_at timestamptz NOT NULL,
        available_seats integer NOT NULL DEFAULT 1,
        seat_price_ars_cents integer NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `;

    await sql`DELETE FROM rides`;
    await sql`DELETE FROM users`;

    const insertedUsers = await sql<{ id: string }[]>`
      INSERT INTO users (full_name, email, verification_status)
      VALUES ('Integration Driver', 'driver.integration@example.com', 'unverified')
      RETURNING id::text
    `;

    const driverId = insertedUsers[0]?.id;
    if (!driverId) {
      throw new Error('Could not insert integration test user');
    }

    await sql`
      INSERT INTO rides (
        driver_user_id,
        origin_city,
        destination_city,
        origin_geom,
        destination_geom,
        departure_at,
        available_seats,
        seat_price_ars_cents
      ) VALUES (
        ${driverId}::uuid,
        'Rosario',
        'Cordoba',
        ST_SetSRID(ST_MakePoint(-60.6505, -32.9442), 4326)::geography,
        ST_SetSRID(ST_MakePoint(-64.1888, -31.4201), 4326)::geography,
        now() + interval '1 day',
        3,
        18000
      )
    `;
  });

  afterAll(async () => {
    await sql`DELETE FROM rides`;
    await sql`DELETE FROM users`;
  });

  it('returns nearby rides ordered by distance', async () => {
    const app = await createApiApp({ bootstrapDatabase: true });

    const response = await app.handle(
      new Request(
        'http://localhost/rides/nearby?latitude=-32.9442&longitude=-60.6505&radiusMeters=100000&limit=10',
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
});
