import { env } from '../config/env';
import { importCarCatalogFromApiNinjas } from '../modules/car-catalog/service';

function parseNumericArg(argName: string): number | undefined {
  const raw = process.argv
    .find((value) => value.startsWith(`${argName}=`))
    ?.split('=')
    .slice(1)
    .join('=');

  if (!raw) {
    return undefined;
  }

  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    throw new Error(`Invalid numeric value for ${argName}: ${raw}`);
  }

  return parsed;
}

async function run(): Promise<void> {
  const year = parseNumericArg('--year');
  const delayMs = parseNumericArg('--delayMs') ?? 100;

  const result = await importCarCatalogFromApiNinjas({
    apiKey: env.API_NINJAS_API_KEY ?? '',
    baseUrl: env.API_NINJAS_BASE_URL,
    year,
    delayMs,
  });

  console.log('Car catalog import finished');
  if (result.year !== undefined) {
    console.log(`Year mode: ${result.year}`);
  } else {
    console.log('Year mode: none (canonical make/model import)');
  }
  console.log(`Makes processed: ${result.makesProcessed}`);
  console.log(`Models processed: ${result.modelsProcessed}`);
  console.log(`Model years processed: ${result.modelYearsProcessed}`);
  console.log(`Failed makes: ${result.failedMakes.length}`);
  console.log(`Availability pruned: ${result.availabilityPruned ? 'yes' : 'no (partial import)'}`);

  if (result.failedMakes.length > 0) {
    console.log(result.failedMakes.join(', '));
  }
}

try {
  await run();
} catch (error) {
  const message = error instanceof Error ? error.message : 'Unknown import error';
  console.error(`Car catalog import failed: ${message}`);
  process.exit(1);
}
