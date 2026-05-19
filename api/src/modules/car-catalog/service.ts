import { and, asc, eq, notInArray } from 'drizzle-orm';

import {
  fetchApiNinjasCarMakes,
  fetchApiNinjasCarModels,
  type ApiNinjasCarsClientConfig,
} from '@car/integrations';

import { carMakes, carModelYears, carModels } from '../../db/schema';
import { db } from '../../lib/db';

export type ImportCarCatalogOptions = {
  apiKey: string;
  baseUrl?: string;
  year?: number;
  delayMs?: number;
};

export type ImportCarCatalogResult = {
  year?: number;
  makesProcessed: number;
  modelsProcessed: number;
  modelYearsProcessed: number;
  failedMakes: string[];
  availabilityPruned: boolean;
};

export const CAR_CATALOG_MIN_YEAR = 1886;
export const CAR_CATALOG_MAX_YEAR = 2100;

type CarMakeRow = {
  id: string;
  name: string;
};

type CarModelRow = {
  id: string;
  makeId: string;
  name: string;
};

type CarModelYearRow = {
  year: number;
};

function normalizeCatalogLabel(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('en-US');
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function assertCatalogYear(year: number): void {
  if (!Number.isInteger(year) || year < CAR_CATALOG_MIN_YEAR || year > CAR_CATALOG_MAX_YEAR) {
    throw new Error(
      `Catalog year must be an integer between ${CAR_CATALOG_MIN_YEAR} and ${CAR_CATALOG_MAX_YEAR}`,
    );
  }
}

async function upsertCarMake(name: string, sourceYear?: number): Promise<string | null> {
  const trimmedName = name.trim();
  if (!trimmedName) {
    return null;
  }

  const normalizedName = normalizeCatalogLabel(trimmedName);

  const [inserted] = await db
    .insert(carMakes)
    .values({
      name: trimmedName,
      normalizedName,
      source: 'api_ninjas',
      sourceYear,
      importedAt: new Date(),
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [carMakes.normalizedName],
      set: {
        name: trimmedName,
        sourceYear,
        importedAt: new Date(),
        updatedAt: new Date(),
      },
    })
    .returning({ id: carMakes.id });

  return inserted?.id ?? null;
}

async function upsertCarModel(
  makeId: string,
  modelName: string,
  sourceYear?: number,
): Promise<string | null> {
  const trimmedName = modelName.trim();
  if (!trimmedName) {
    return null;
  }

  const normalizedName = normalizeCatalogLabel(trimmedName);

  const [inserted] = await db
    .insert(carModels)
    .values({
      makeId,
      name: trimmedName,
      normalizedName,
      source: 'api_ninjas',
      sourceYear,
      importedAt: new Date(),
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [carModels.makeId, carModels.normalizedName],
      set: {
        name: trimmedName,
        sourceYear,
        importedAt: new Date(),
        updatedAt: new Date(),
      },
    })
    .returning({ id: carModels.id });

  return inserted?.id ?? null;
}

async function upsertCarModelYear(modelId: string, year: number): Promise<void> {
  await db
    .insert(carModelYears)
    .values({
      modelId,
      year,
      source: 'api_ninjas',
      importedAt: new Date(),
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [carModelYears.modelId, carModelYears.year],
      set: {
        source: 'api_ninjas',
        importedAt: new Date(),
        updatedAt: new Date(),
      },
    });
}

async function pruneModelAvailabilityForYear(
  year: number,
  importedModelIds: string[],
): Promise<void> {
  if (importedModelIds.length === 0) {
    await db.delete(carModelYears).where(eq(carModelYears.year, year));
    return;
  }

  await db
    .delete(carModelYears)
    .where(and(eq(carModelYears.year, year), notInArray(carModelYears.modelId, importedModelIds)));
}

export async function listCatalogMakes(): Promise<CarMakeRow[]> {
  return await db
    .select({
      id: carMakes.id,
      name: carMakes.name,
    })
    .from(carMakes)
    .orderBy(asc(carMakes.name));
}

export async function listCatalogModelsByMakeId(makeId: string): Promise<CarModelRow[]> {
  return await db
    .select({
      id: carModels.id,
      makeId: carModels.makeId,
      name: carModels.name,
    })
    .from(carModels)
    .where(eq(carModels.makeId, makeId))
    .orderBy(asc(carModels.name));
}

export async function listCatalogModelsByMakeName(makeName: string): Promise<CarModelRow[]> {
  const normalizedMakeName = normalizeCatalogLabel(makeName);

  return await db
    .select({
      id: carModels.id,
      makeId: carModels.makeId,
      name: carModels.name,
    })
    .from(carModels)
    .innerJoin(carMakes, eq(carMakes.id, carModels.makeId))
    .where(eq(carMakes.normalizedName, normalizedMakeName))
    .orderBy(asc(carModels.name));
}

export async function listCatalogModelYears(modelId: string): Promise<CarModelYearRow[]> {
  return await db
    .select({
      year: carModelYears.year,
    })
    .from(carModelYears)
    .where(eq(carModelYears.modelId, modelId))
    .orderBy(asc(carModelYears.year));
}

export async function importCarCatalogFromApiNinjas(
  options: ImportCarCatalogOptions,
): Promise<ImportCarCatalogResult> {
  const apiKey = options.apiKey.trim();
  if (!apiKey) {
    throw new Error('Missing API_NINJAS_API_KEY. Paste it in your .env file first.');
  }

  if (options.year !== undefined) {
    assertCatalogYear(options.year);
  }

  const providerConfig: ApiNinjasCarsClientConfig = {
    apiKey,
    baseUrl: options.baseUrl,
  };

  const makes = await fetchApiNinjasCarMakes(providerConfig, {
    year: options.year,
  });

  let makesProcessed = 0;
  let modelsProcessed = 0;
  let modelYearsProcessed = 0;
  const failedMakes: string[] = [];
  const importedModelIds = new Set<string>();

  for (const make of makes) {
    const makeId = await upsertCarMake(make, options.year);
    if (!makeId) {
      continue;
    }

    makesProcessed += 1;

    try {
      const models = await fetchApiNinjasCarModels(providerConfig, {
        make,
        year: options.year,
      });

      for (const model of models) {
        const modelId = await upsertCarModel(makeId, model, options.year);
        if (modelId) {
          if (options.year !== undefined) {
            await upsertCarModelYear(modelId, options.year);
            importedModelIds.add(modelId);
            modelYearsProcessed += 1;
          }
          modelsProcessed += 1;
        }
      }
    } catch {
      failedMakes.push(make);
    }

    if ((options.delayMs ?? 0) > 0) {
      await sleep(options.delayMs ?? 0);
    }
  }

  let availabilityPruned = false;
  if (options.year !== undefined && failedMakes.length === 0) {
    await pruneModelAvailabilityForYear(options.year, Array.from(importedModelIds));
    availabilityPruned = true;
  }

  return {
    year: options.year,
    makesProcessed,
    modelsProcessed,
    modelYearsProcessed,
    failedMakes,
    availabilityPruned,
  };
}
