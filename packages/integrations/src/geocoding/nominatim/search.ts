import { z } from 'zod';

const nominatimSearchItemSchema = z.object({
  place_id: z.union([z.string(), z.number()]),
  display_name: z.string().min(1),
  lat: z.string().min(1),
  lon: z.string().min(1),
  address: z
    .object({
      road: z.string().optional(),
      house_number: z.string().optional(),
      city: z.string().optional(),
      town: z.string().optional(),
      village: z.string().optional(),
      municipality: z.string().optional(),
      state: z.string().optional(),
      country_code: z.string().optional(),
    })
    .default({}),
});

const nominatimSearchResponseSchema = z.array(nominatimSearchItemSchema);

export type NominatimSearchClientConfig = {
  baseUrl: string;
  email?: string;
  timeoutMs?: number;
  userAgent?: string;
};

export type SearchStructuredAddressInput = {
  street: string;
  city: string;
  state?: string;
  countryCode?: string;
  limit?: number;
};

export type NominatimAddressResult = {
  providerId: string;
  label: string;
  displayName: string;
  latitude: number;
  longitude: number;
  streetName: string | null;
  houseNumber: string | null;
  cityName: string | null;
  state: string | null;
  countryCode: string | null;
};

function getBaseUrl(baseUrl: string): string {
  return baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
}

function buildAddressLabel(
  streetName: string | undefined,
  houseNumber: string | undefined,
  displayName: string,
): string {
  if (streetName && houseNumber) {
    return `${streetName} ${houseNumber}`;
  }

  if (streetName) {
    return streetName;
  }

  return displayName.split(',')[0]?.trim() || displayName;
}

function buildFreeformAddressQuery(input: SearchStructuredAddressInput): string {
  return [input.street, input.city, input.state]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join(', ');
}

function hasHouseNumberQuery(value: string): boolean {
  return /\d/.test(value);
}

async function parseJsonResponse(response: Response): Promise<unknown> {
  const text = await response.text();
  return text ? JSON.parse(text) : [];
}

export class NominatimSearchError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly responseBody: unknown,
  ) {
    super(message);
    this.name = 'NominatimSearchError';
  }
}

function mapNominatimAddressResults(responseBody: unknown): NominatimAddressResult[] {
  return nominatimSearchResponseSchema.parse(responseBody).map((item) => ({
    providerId: String(item.place_id),
    label: buildAddressLabel(item.address.road, item.address.house_number, item.display_name),
    displayName: item.display_name,
    latitude: Number(item.lat),
    longitude: Number(item.lon),
    streetName: item.address.road ?? null,
    houseNumber: item.address.house_number ?? null,
    cityName:
      item.address.city ??
      item.address.town ??
      item.address.village ??
      item.address.municipality ??
      null,
    state: item.address.state ?? null,
    countryCode: item.address.country_code?.toUpperCase() ?? null,
  }));
}

async function fetchNominatimAddresses(
  config: NominatimSearchClientConfig,
  url: URL,
): Promise<NominatimAddressResult[]> {
  if (config.email) {
    url.searchParams.set('email', config.email);
  }

  const controller = new AbortController();
  const timeoutMs = config.timeoutMs ?? 5000;
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'Accept-Language': 'es-AR',
        ...(config.userAgent ? { 'User-Agent': config.userAgent } : {}),
      },
      signal: controller.signal,
    });

    const responseBody = await parseJsonResponse(response);

    if (!response.ok) {
      throw new NominatimSearchError(
        'Nominatim search request failed',
        response.status,
        responseBody,
      );
    }

    return mapNominatimAddressResults(responseBody);
  } catch (error) {
    if (error instanceof NominatimSearchError) {
      throw error;
    }

    if (error instanceof Error && error.name === 'AbortError') {
      throw new NominatimSearchError('Nominatim search request timed out', 504, { timeoutMs });
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function createBaseSearchUrl(
  config: NominatimSearchClientConfig,
  input: SearchStructuredAddressInput,
): URL {
  const url = new URL(`${getBaseUrl(config.baseUrl)}/search`);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('limit', String(Math.min(Math.max(input.limit ?? 8, 1), 10)));

  if (input.countryCode) {
    url.searchParams.set('countrycodes', input.countryCode.toLowerCase());
  }

  return url;
}

function createStructuredSearchUrl(
  config: NominatimSearchClientConfig,
  input: SearchStructuredAddressInput,
): URL {
  const url = createBaseSearchUrl(config, input);
  url.searchParams.set('street', input.street);
  url.searchParams.set('city', input.city);

  if (input.state) {
    url.searchParams.set('state', input.state);
  }

  return url;
}

function createFreeformSearchUrl(
  config: NominatimSearchClientConfig,
  input: SearchStructuredAddressInput,
): URL {
  const url = createBaseSearchUrl(config, input);
  url.searchParams.set('q', buildFreeformAddressQuery(input));
  return url;
}

export async function searchStructuredAddresses(
  config: NominatimSearchClientConfig,
  input: SearchStructuredAddressInput,
): Promise<NominatimAddressResult[]> {
  const structuredResults = await fetchNominatimAddresses(
    config,
    createStructuredSearchUrl(config, input),
  );
  const needsHouseNumberFallback =
    hasHouseNumberQuery(input.street) && !structuredResults.some((result) => result.houseNumber);

  if (structuredResults.length > 0 && !needsHouseNumberFallback) {
    return structuredResults;
  }

  const freeformResults = await fetchNominatimAddresses(
    config,
    createFreeformSearchUrl(config, input),
  );

  return freeformResults.length > 0 ? freeformResults : structuredResults;
}
