import { z } from 'zod';

const carCatalogListSchema = z.array(z.string().min(1));

const carModelsInputSchema = z.object({
  make: z.string().min(1),
  year: z.number().int().min(1886).max(2100).optional(),
});

const carMakesInputSchema = z.object({
  year: z.number().int().min(1886).max(2100).optional(),
});

export type ApiNinjasCarsClientConfig = {
  apiKey: string;
  baseUrl?: string;
};

export type FetchApiNinjasCarMakesInput = z.infer<typeof carMakesInputSchema>;
export type FetchApiNinjasCarModelsInput = z.infer<typeof carModelsInputSchema>;

function getApiNinjasBaseUrl(baseUrl?: string): string {
  const fallback = 'https://api.api-ninjas.com/v1';
  const resolved = baseUrl ?? fallback;
  return resolved.endsWith('/') ? resolved.slice(0, -1) : resolved;
}

function normalizeCatalogEntry(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

function dedupeCatalogEntries(entries: string[]): string[] {
  const unique = new Map<string, string>();

  for (const entry of entries) {
    const normalized = normalizeCatalogEntry(entry);
    if (!normalized) {
      continue;
    }

    const key = normalized.toLocaleLowerCase('en-US');
    if (!unique.has(key)) {
      unique.set(key, normalized);
    }
  }

  return Array.from(unique.values());
}

async function fetchCatalogList(
  config: ApiNinjasCarsClientConfig,
  endpoint: 'carmakes' | 'carmodels',
  query: Record<string, string | undefined>,
): Promise<string[]> {
  const apiKey = config.apiKey.trim();
  if (!apiKey) {
    throw new Error('API Ninjas API key is required');
  }

  const url = new URL(`${getApiNinjasBaseUrl(config.baseUrl)}/${endpoint}`);

  for (const [key, value] of Object.entries(query)) {
    if (!value) {
      continue;
    }

    url.searchParams.set(key, value);
  }

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      'X-Api-Key': apiKey,
    },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `API Ninjas ${endpoint} request failed with status ${response.status}: ${body}`,
    );
  }

  const parsed = carCatalogListSchema.parse(await response.json());
  return dedupeCatalogEntries(parsed);
}

export async function fetchApiNinjasCarMakes(
  config: ApiNinjasCarsClientConfig,
  input?: FetchApiNinjasCarMakesInput,
): Promise<string[]> {
  const payload = carMakesInputSchema.parse(input ?? {});

  return await fetchCatalogList(config, 'carmakes', {
    year: payload.year?.toString(),
  });
}

export async function fetchApiNinjasCarModels(
  config: ApiNinjasCarsClientConfig,
  input: FetchApiNinjasCarModelsInput,
): Promise<string[]> {
  const payload = carModelsInputSchema.parse(input);

  return await fetchCatalogList(config, 'carmodels', {
    make: payload.make,
    year: payload.year?.toString(),
  });
}
