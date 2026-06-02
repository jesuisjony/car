if (process.env.NODE_ENV && process.env.NODE_ENV !== 'development') {
  throw new Error('reset-qa-test-db must run with NODE_ENV=development or unset');
}

const databaseUrl =
  process.env.DATABASE_URL ??
  process.env.TEST_DATABASE_URL ??
  'postgres://car:car@localhost:5432/car_test';

process.env.NODE_ENV = 'development';
process.env.DATABASE_URL = databaseUrl;
process.env.TEST_DATABASE_URL = process.env.TEST_DATABASE_URL ?? databaseUrl;
process.env.REDIS_URL = process.env.REDIS_URL ?? 'redis://127.0.0.1:6379/1';
process.env.REDIS_TOKEN = process.env.REDIS_TOKEN ?? '';
process.env.EMAIL_OTP_PROVIDER = process.env.EMAIL_OTP_PROVIDER ?? 'console';
process.env.PHONE_OTP_BACKEND = process.env.PHONE_OTP_BACKEND ?? 'console';
process.env.BUS_TICKETS_PROVIDER = process.env.BUS_TICKETS_PROVIDER ?? 'demo';
process.env.ENABLE_DEMO_TRIP_OFFERS = process.env.ENABLE_DEMO_TRIP_OFFERS ?? 'true';
process.env.POSTHOG_DISABLED = process.env.POSTHOG_DISABLED ?? 'true';

if (!/(_test|localhost|127\.0\.0\.1)/.test(databaseUrl)) {
  throw new Error(`Refusing to reset non-local/non-test database: ${databaseUrl}`);
}

console.log(`[qa:db] resetting ${databaseUrl}`);

const { sql } = await import('../api/src/lib/db');
const { ensureDatabaseMigrated } = await import('../api/src/lib/db-migrate');
const { ensureDemoAuthUsersSeeded } = await import('../api/src/modules/auth/demo-seed');
const { ensureDemoTripsSeeded } = await import('../api/src/modules/trips/demo-seed');

await sql`DROP SCHEMA IF EXISTS public CASCADE`;
await sql`CREATE SCHEMA public`;
await sql`CREATE EXTENSION IF NOT EXISTS postgis`;
await ensureDatabaseMigrated();
await ensureDemoAuthUsersSeeded();
await ensureDemoTripsSeeded();
await sql.end({ timeout: 5 });

console.log('[qa:db] reset complete');
