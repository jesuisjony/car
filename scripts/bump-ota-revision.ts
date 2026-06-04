/**
 * Increments app/ota-revision.json and prints OTA_REVISION for eas update.
 * Usage: eval "$(bun run ./scripts/bump-ota-revision.ts)" && cd app && eas update --channel production
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const revisionPath = join(import.meta.dir, '..', 'app', 'ota-revision.json');

type OtaRevisionFile = { revision: number };

function readRevision(): OtaRevisionFile {
  const raw = readFileSync(revisionPath, 'utf8');
  const parsed = JSON.parse(raw) as OtaRevisionFile;
  if (!Number.isInteger(parsed.revision) || parsed.revision < 0) {
    throw new Error(`Invalid ota-revision.json: ${raw}`);
  }
  return parsed;
}

const next = readRevision().revision + 1;
writeFileSync(revisionPath, `${JSON.stringify({ revision: next }, null, 2)}\n`, 'utf8');

process.stdout.write(`export OTA_REVISION=${next}\n`);
