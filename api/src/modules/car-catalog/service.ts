import { asc, eq } from 'drizzle-orm';

import {
  fetchApiNinjasCarMakes,
  fetchApiNinjasCarModels,
  type ApiNinjasCarsClientConfig,
} from '@car/integrations-ar';

import { carMakes, carModels } from '../../db/schema';
import { db } from '../../lib/db';

export type ImportCarCatalogOptions = {
  apiKey: string;
  baseUrl?: string;
  year?: number;
  delayMs?: number;
};

export type ImportCarCatalogResult = {
  makesProcessed: number;
  modelsProcessed: number;
  failedMakes: string[];
};

type CarMakeRow = {
  id: string;
  name: string;
};

type CarModelRow = {
  id: string;
  makeId: string;
  name: string;
};

function normalizeCatalogLabel(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('en-US');
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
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

export async function importCarCatalogFromApiNinjas(
  options: ImportCarCatalogOptions,
): Promise<ImportCarCatalogResult> {
  const apiKey = options.apiKey.trim();
  if (!apiKey) {
    throw new Error('Missing API_NINJAS_API_KEY. Paste it in your .env file first.');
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
  const failedMakes: string[] = [];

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

  return {
    makesProcessed,
    modelsProcessed,
    failedMakes,
  };
}
