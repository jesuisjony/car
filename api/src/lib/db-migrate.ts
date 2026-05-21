import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { readMigrationFiles } from 'drizzle-orm/migrator';
import { migrate } from 'drizzle-orm/postgres-js/migrator';

import { db, sql } from './db';

const migrationsFolder = join(dirname(fileURLToPath(import.meta.url)), '../db/migrations');

export async function ensureDatabaseMigrated(): Promise<void> {
  await migrate(db, { migrationsFolder });
  await repairMissingUserBioColumn();
}

async function repairMissingUserBioColumn(): Promise<void> {
  const [{ exists }] = await sql<[{ exists: boolean }]>`
    SELECT EXISTS (
      SELECT 1
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'users'
        AND column_name = 'bio'
    ) AS "exists"
  `;

  if (!exists) {
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS bio text`;
  }

  const migrations = readMigrationFiles({ migrationsFolder });
  const bioMigration = migrations.at(-1);

  if (!bioMigration) {
    return;
  }

  const [{ recorded }] = await sql<[{ recorded: boolean }]>`
    SELECT EXISTS (
      SELECT 1
      FROM drizzle.__drizzle_migrations
      WHERE hash = ${bioMigration.hash}
    ) AS "recorded"
  `;

  if (recorded) {
    return;
  }

  const maxJournalMillis = Math.max(...migrations.map((migration) => migration.folderMillis));
  const [{ lastCreatedAt }] = await sql<[{ lastCreatedAt: string | null }]>`
    SELECT created_at::text AS "lastCreatedAt"
    FROM drizzle.__drizzle_migrations
    ORDER BY created_at DESC
    LIMIT 1
  `;

  const lastMillis = lastCreatedAt ? Number(lastCreatedAt) : 0;

  if (lastMillis > maxJournalMillis) {
    await sql`
      UPDATE drizzle.__drizzle_migrations
      SET hash = ${bioMigration.hash},
          created_at = ${bioMigration.folderMillis}
      WHERE created_at = (SELECT MAX(created_at) FROM drizzle.__drizzle_migrations)
    `;
    return;
  }

  await sql`
    INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
    VALUES (${bioMigration.hash}, ${bioMigration.folderMillis})
  `;
}
