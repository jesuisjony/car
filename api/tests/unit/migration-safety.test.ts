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
});
