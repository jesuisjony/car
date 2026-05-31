import { and, eq, isNotNull, isNull, or } from 'drizzle-orm';

import { driverDocuments, users } from '../db/schema';
import { db, sql } from '../lib/db';
import { encryptedPiiUpdate, encryptPii, hashPii } from '../lib/pii';

const BATCH_SIZE = 100;

function hasFlag(flag: string): boolean {
  return process.argv.includes(flag);
}

async function encryptUsers(dryRun: boolean): Promise<number> {
  const rows = await db
    .select({
      id: users.id,
      dni: users.dni,
      phoneNumber: users.phoneNumber,
      phoneNumberEncrypted: users.phoneNumberEncrypted,
      phoneNumberHash: users.phoneNumberHash,
      driverLicenseNumber: users.driverLicenseNumber,
    })
    .from(users)
    .where(
      or(
        isNotNull(users.dni),
        isNotNull(users.driverLicenseNumber),
        and(
          isNotNull(users.phoneNumber),
          or(isNull(users.phoneNumberEncrypted), isNull(users.phoneNumberHash)),
        ),
      ),
    );

  if (dryRun) {
    console.log(`[dry-run] Would encrypt PII for ${rows.length} user row(s).`);
    return rows.length;
  }

  let updatedUsers = 0;

  for (let offset = 0; offset < rows.length; offset += BATCH_SIZE) {
    const batch = rows.slice(offset, offset + BATCH_SIZE);

    await db.transaction(async (tx) => {
      for (const row of batch) {
        await tx
          .update(users)
          .set({
            updatedAt: new Date(),
            ...encryptedPiiUpdate({
              dni: row.dni,
              phoneNumber: row.phoneNumber,
              driverLicenseNumber: row.driverLicenseNumber,
            }),
          })
          .where(eq(users.id, row.id));
      }
    });

    updatedUsers += batch.length;
    console.log(`Encrypted users: ${updatedUsers}/${rows.length}`);
  }

  return updatedUsers;
}

async function encryptDriverDocuments(dryRun: boolean): Promise<number> {
  const documents = await db
    .select({
      id: driverDocuments.id,
      licenseNumber: driverDocuments.licenseNumber,
    })
    .from(driverDocuments)
    .where(isNotNull(driverDocuments.licenseNumber));

  if (dryRun) {
    console.log(
      `[dry-run] Would encrypt license numbers for ${documents.length} driver document row(s).`,
    );
    return documents.length;
  }

  let updatedDriverDocuments = 0;

  for (let offset = 0; offset < documents.length; offset += BATCH_SIZE) {
    const batch = documents.slice(offset, offset + BATCH_SIZE);

    await db.transaction(async (tx) => {
      for (const document of batch) {
        await tx
          .update(driverDocuments)
          .set({
            licenseNumber: null,
            licenseNumberEncrypted: encryptPii(document.licenseNumber),
            licenseNumberHash: hashPii(document.licenseNumber),
            updatedAt: new Date(),
          })
          .where(eq(driverDocuments.id, document.id));
      }
    });

    updatedDriverDocuments += batch.length;
    console.log(`Encrypted driver documents: ${updatedDriverDocuments}/${documents.length}`);
  }

  return updatedDriverDocuments;
}

async function run(): Promise<void> {
  const dryRun = hasFlag('--dry-run');

  if (dryRun) {
    console.log('Running in dry-run mode (no database writes).');
  }

  const updatedUsers = await encryptUsers(dryRun);
  const updatedDriverDocuments = await encryptDriverDocuments(dryRun);

  if (dryRun) {
    console.log('Dry-run complete.');
    return;
  }

  console.log(`Encrypted PII for ${updatedUsers} user row(s).`);
  console.log(`Encrypted license numbers for ${updatedDriverDocuments} driver document row(s).`);
  console.log('Plaintext phone_number is intentionally retained for Better Auth compatibility.');
}

try {
  await run();
  await sql.end();
} catch (error) {
  await sql.end({ timeout: 1 }).catch(() => undefined);
  const message = error instanceof Error ? error.message : 'Unknown PII encryption error';
  console.error(`User PII encryption failed: ${message}`);
  process.exit(1);
}
