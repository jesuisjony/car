import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { readMigrationFiles } from 'drizzle-orm/migrator';

import { sql } from './db';

const migrationsFolder = join(dirname(fileURLToPath(import.meta.url)), '../db/migrations');
const USER_BIO_MIGRATION_MILLIS = 1700000000018;

async function ensureMigrationsTable(): Promise<void> {
  await sql`CREATE SCHEMA IF NOT EXISTS drizzle`;
  await sql`
    CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (
      id SERIAL PRIMARY KEY,
      hash text NOT NULL,
      created_at bigint
    )
  `;
}

async function getAppliedMigrationHashes(): Promise<Set<string>> {
  const rows = await sql<{ hash: string }[]>`
    SELECT hash
    FROM drizzle.__drizzle_migrations
  `;

  return new Set(rows.map((row) => row.hash));
}

function shouldRunBeforeMigrationTransaction(statement: string): boolean {
  return /\bALTER\s+TYPE\b[\s\S]*\bADD\s+VALUE\b/i.test(statement);
}

/**
 * Drizzle's built-in migrate() only runs files newer than MAX(created_at).
 * If later migrations were recorded out of order, earlier SQL never runs.
 * Apply any journal entry whose hash is missing from __drizzle_migrations.
 */
async function applyPendingMigrationsByHash(): Promise<void> {
  const migrations = readMigrationFiles({ migrationsFolder });
  const appliedHashes = await getAppliedMigrationHashes();

  for (const migration of migrations) {
    if (appliedHashes.has(migration.hash)) {
      continue;
    }

    for (const statement of migration.sql) {
      const trimmed = statement.trim();

      if (!trimmed || !shouldRunBeforeMigrationTransaction(trimmed)) {
        continue;
      }

      await sql.unsafe(trimmed);
    }

    await sql.begin(async (tx) => {
      for (const statement of migration.sql) {
        const trimmed = statement.trim();

        if (!trimmed || shouldRunBeforeMigrationTransaction(trimmed)) {
          continue;
        }

        await tx.unsafe(trimmed);
      }

      await tx`
        INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
        VALUES (${migration.hash}, ${migration.folderMillis})
      `;
    });

    appliedHashes.add(migration.hash);
  }
}

export async function ensureDatabaseMigrated(): Promise<void> {
  await ensureMigrationsTable();
  await applyPendingMigrationsByHash();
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

  if (exists) {
    return;
  }

  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS bio text`;

  const migrations = readMigrationFiles({ migrationsFolder });
  const bioMigration = migrations.find(
    (migration) => migration.folderMillis === USER_BIO_MIGRATION_MILLIS,
  );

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

  await sql`
    INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
    VALUES (${bioMigration.hash}, ${bioMigration.folderMillis})
  `;
}
