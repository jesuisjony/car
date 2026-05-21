#!/usr/bin/env bun
/**
 * Import Argentina cities from GeoNames into the local database.
 *
 * Usage:
 *   bun run scripts/import-argentina-cities.ts
 *
 * This downloads the AR.zip dump from GeoNames, filters for actual cities
 * (feature class P, excluding suburbs/neighborhoods), and inserts them into
 * the `cities` table with `feature_code` populated.
 */

import { readFile, unlink } from 'node:fs/promises';
import { resolve } from 'node:path';

import { execSync } from 'node:child_process';

const GEONAMES_AR_URL = 'https://download.geonames.org/export/dump/AR.zip';
const TMP_DIR = resolve(process.cwd(), '.tmp');
const ZIP_PATH = resolve(TMP_DIR, 'AR.zip');
const TXT_PATH = resolve(TMP_DIR, 'AR.txt');

// Feature codes that represent actual cities/towns (not neighborhoods/suburbs)
const CITY_FEATURE_CODES = new Set([
  'PPL', // populated place
  'PPLA', // seat of a first-order admin division
  'PPLA2', // seat of a second-order admin division
  'PPLA3', // seat of a third-order admin division
  'PPLA4', // seat of a fourth-order admin division
  'PPLA5', // seat of a fifth-order admin division
  'PPLC', // capital of a political entity
  'PPLG', // seat of government of a political entity
  'PPLL', // populated locality
]);

type GeoNamesRow = {
  geonameId: string;
  name: string;
  asciiName: string;
  alternateNames: string;
  latitude: string;
  longitude: string;
  featureClass: string;
  featureCode: string;
  countryCode: string;
  cc2: string;
  admin1Code: string;
  admin2Code: string;
  admin3Code: string;
  admin4Code: string;
  population: string;
  elevation: string;
  dem: string;
  timezone: string;
  modificationDate: string;
};

async function downloadFile(url: string, dest: string): Promise<void> {
  // Use curl to handle redirects and set a User-Agent (GeoNames can block bare fetch)
  execSync(`curl -L -A "car-city-seeder/1.0" -o "${dest}" "${url}"`, {
    stdio: ['inherit', 'pipe', 'pipe'],
    timeout: 120_000,
  });
}

async function unzipFile(zipPath: string, extractDir: string): Promise<void> {
  // Use system unzip (available on macOS and most Linux distros)
  execSync(`unzip -o "${zipPath}" -d "${extractDir}"`, {
    stdio: ['inherit', 'pipe', 'pipe'],
    timeout: 60_000,
  });
}

function parseGeoNamesLine(line: string): GeoNamesRow | null {
  const parts = line.split('\t');
  if (parts.length < 19) return null;

  return {
    geonameId: parts[0],
    name: parts[1],
    asciiName: parts[2],
    alternateNames: parts[3],
    latitude: parts[4],
    longitude: parts[5],
    featureClass: parts[6],
    featureCode: parts[7],
    countryCode: parts[8],
    cc2: parts[9],
    admin1Code: parts[10],
    admin2Code: parts[11],
    admin3Code: parts[12],
    admin4Code: parts[13],
    population: parts[14],
    elevation: parts[15],
    dem: parts[16],
    timezone: parts[17],
    modificationDate: parts[18],
  };
}

function toSearchName(name: string, admin1Name: string | null): string {
  return normalizeSearchText([name, admin1Name, 'AR'].filter(Boolean).join(' '));
}

function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function main(): Promise<void> {
  const { mkdir } = await import('node:fs/promises');
  await mkdir(TMP_DIR, { recursive: true });

  console.log('Downloading AR.zip from GeoNames...');
  await downloadFile(GEONAMES_AR_URL, ZIP_PATH);

  console.log('Extracting AR.txt...');
  await unzipFile(ZIP_PATH, TMP_DIR);

  console.log('Parsing cities...');
  const raw = await readFile(TXT_PATH, 'utf8');
  const lines = raw.split('\n').filter((line) => line.trim());

  const cities: Array<{
    name: string;
    admin1Code: string | null;
    admin1Name: string | null;
    slug: string;
    searchName: string;
    latitude: number;
    longitude: number;
    population: number | null;
    featureCode: string;
  }> = [];

  // GeoNames admin1 codes for Argentina provinces
  const admin1Names: Record<string, string> = {
    '01': 'Buenos Aires',
    '02': 'Catamarca',
    '03': 'Chaco',
    '04': 'Chubut',
    '05': 'Córdoba',
    '06': 'Corrientes',
    '07': 'Ciudad Autónoma de Buenos Aires',
    '08': 'Entre Ríos',
    '09': 'Formosa',
    '10': 'Jujuy',
    '11': 'La Pampa',
    '12': 'La Rioja',
    '13': 'Mendoza',
    '14': 'Misiones',
    '15': 'Neuquén',
    '16': 'Río Negro',
    '17': 'Salta',
    '18': 'San Juan',
    '19': 'San Luis',
    '20': 'Santa Cruz',
    '21': 'Santa Fe',
    '22': 'Santiago del Estero',
    '23': 'Tierra del Fuego',
    '24': 'Tucumán',
  };

  for (const line of lines) {
    const row = parseGeoNamesLine(line);
    if (!row) continue;
    if (row.featureClass !== 'P') continue;
    if (!CITY_FEATURE_CODES.has(row.featureCode)) continue;

    const population = row.population ? Number(row.population) : null;
    const admin1Code = row.admin1Code || null;
    const admin1Name = admin1Code ? (admin1Names[admin1Code] ?? admin1Code) : null;
    const name = row.name;
    const slug = toSlug(name);
    const searchName = toSearchName(name, admin1Name);

    cities.push({
      name,
      admin1Code,
      admin1Name,
      slug,
      searchName,
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
      population: Number.isFinite(population) && population > 0 ? population : null,
      featureCode: row.featureCode,
    });
  }

  console.log(`Parsed ${cities.length} cities. Inserting into database...`);

  // Import sql from API lib
  const { sql } = await import('../api/src/lib/db');

  let inserted = 0;
  const batchSize = 500;

  for (let i = 0; i < cities.length; i += batchSize) {
    const batchRaw = cities.slice(i, i + batchSize);

    // Deduplicate by unique key (country_code, admin1_code, slug) within the batch
    const seen = new Set<string>();
    const batch = batchRaw.filter((city) => {
      const key = `${city.admin1Code ?? ''}|${city.slug}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    const values = batch
      .map(
        (city) =>
          `('AR', ${city.admin1Code ? `'${city.admin1Code.replace(/'/g, "''")}'` : 'NULL'}, ${city.admin1Name ? `'${city.admin1Name.replace(/'/g, "''")}'` : 'NULL'}, '${city.name.replace(/'/g, "''")}', '${city.slug.replace(/'/g, "''")}', '${city.searchName.replace(/'/g, "''")}', ${city.latitude}, ${city.longitude}, ST_SetSRID(ST_MakePoint(${city.longitude}, ${city.latitude}), 4326)::geography, ${city.population ?? 'NULL'}, '${city.featureCode}')`,
      )
      .join(',\n');

    await sql`
      INSERT INTO cities (
        country_code, admin1_code, admin1_name, name, slug, search_name,
        latitude, longitude, center, population, feature_code
      )
      VALUES ${sql.unsafe(values)}
      ON CONFLICT (country_code, admin1_code, slug) DO UPDATE SET
        name = EXCLUDED.name,
        admin1_name = EXCLUDED.admin1_name,
        search_name = EXCLUDED.search_name,
        latitude = EXCLUDED.latitude,
        longitude = EXCLUDED.longitude,
        center = EXCLUDED.center,
        population = EXCLUDED.population,
        feature_code = EXCLUDED.feature_code,
        updated_at = now()
    `;

    inserted += batch.length;
    console.log(
      `  inserted ${inserted}/${cities.length} (batch ${i / batchSize + 1}, ${batchRaw.length - batch.length} duplicates skipped)`,
    );
  }

  // Cleanup
  await unlink(ZIP_PATH).catch(() => {});
  await unlink(TXT_PATH).catch(() => {});

  console.log(`Done. ${inserted} Argentina cities imported.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
