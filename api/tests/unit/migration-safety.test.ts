import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

describe('migration safety', () => {
  it('keeps the legacy rides cleanup migration non-destructive for unmatched bookings', async () => {
    const migration = await readFile(
      resolve(process.cwd(), 'src/db/migrations/0025_remove_legacy_rides.sql'),
      'utf8',
    );

    expect(migration).toContain('legacy_bookings_trip_migration_failures');
    expect(migration).toContain('normalize_legacy_trip_city');
    expect(migration).toMatch(/RAISE EXCEPTION[\s\S]+bookings could not be mapped to trips/i);
    expect(migration).not.toMatch(/DELETE\s+FROM\s+bookings/i);
  });

  it('adds soft-delete columns without deleting core trip records', async () => {
    const migration = await readFile(
      resolve(process.cwd(), 'src/db/migrations/0027_api_hardening.sql'),
      'utf8',
    );

    expect(migration).toMatch(/ALTER TABLE trips[\s\S]+ADD COLUMN IF NOT EXISTS deleted_at/i);
    expect(migration).toMatch(/ALTER TABLE bookings[\s\S]+ADD COLUMN IF NOT EXISTS deleted_at/i);
    expect(migration).toMatch(
      /ALTER TABLE trip_participants[\s\S]+ADD COLUMN IF NOT EXISTS deleted_at/i,
    );
    expect(migration).not.toMatch(/DELETE\s+FROM\s+(trips|bookings|trip_participants)/i);
  });

  it('adds trip check constraints that match the Drizzle schema', async () => {
    const migration = await readFile(
      resolve(process.cwd(), 'src/db/migrations/0029_trip_check_constraints.sql'),
      'utf8',
    );

    expect(migration).toContain('trips_route_distance_meters_non_negative');
    expect(migration).toContain('trips_route_duration_seconds_non_negative');
    expect(migration).toContain('trips_available_seats_positive');
    expect(migration).toContain('trips_seat_price_ars_cents_positive');
    expect(migration).toContain('trip_participants_seats_reserved_positive');
    expect(migration).toContain('trip_reviews_score_range');
    expect(migration).toContain('trip_reviews_no_self_review');
  });

  it('adds encrypted user PII columns without mutating existing rows automatically', async () => {
    const migration = await readFile(
      resolve(process.cwd(), 'src/db/migrations/0028_encrypt_user_pii.sql'),
      'utf8',
    );

    expect(migration).toMatch(/ADD COLUMN IF NOT EXISTS dni_encrypted/i);
    expect(migration).toMatch(/ADD COLUMN IF NOT EXISTS dni_hash/i);
    expect(migration).toMatch(/ADD COLUMN IF NOT EXISTS driver_license_number_encrypted/i);
    expect(migration).toMatch(/ADD COLUMN IF NOT EXISTS phone_number_hash/i);
    expect(migration).toMatch(/ALTER TABLE driver_documents[\s\S]+license_number_encrypted/i);
    expect(migration).toMatch(/driver_documents_license_number_hash_idx/i);
    expect(migration).not.toMatch(/UPDATE\s+users/i);
    expect(migration).not.toMatch(/DELETE\s+FROM\s+users/i);
    expect(migration).not.toMatch(/UPDATE\s+driver_documents/i);
    expect(migration).not.toMatch(/DELETE\s+FROM\s+driver_documents/i);
  });
});
