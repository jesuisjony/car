import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Config } from 'drizzle-kit';

// drizzle-kit runs from api/ so it never sees the root .env — load it explicitly.
function loadRootEnv() {
  const candidates = [resolve(process.cwd(), '../.env.local'), resolve(process.cwd(), '../.env')];
  for (const filePath of candidates) {
    if (!existsSync(filePath)) continue;
    for (const rawLine of readFileSync(filePath, 'utf8').split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const sep = line.indexOf('=');
      if (sep === -1) continue;
      const key = line.slice(0, sep).trim();
      if (!key || process.env[key] !== undefined) continue;
      process.env[key] = line
        .slice(sep + 1)
        .trim()
        .replace(/^["']|["']$/g, '');
    }
  }
}
loadRootEnv();

export default {
  schema: './src/db/schema.ts',
  out: './src/db/migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? 'postgres://car:car@localhost:5433/car',
  },
} satisfies Config;
