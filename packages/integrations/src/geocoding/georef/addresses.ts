import { z } from 'zod';

const georefAddressSchema = z.object({
  altura: z.object({ valor: z.number().nullable().optional() }).optional(),
  calle: z.object({ nombre: z.string().nullable().optional() }).optional(),
  nomenclatura: z.string().nullable().optional(),
  ubicacion: z
    .object({ lat: z.number().nullable().optional(), lon: z.number().nullable().optional() })
    .optional(),
  localidad_censal: z.object({ nombre: z.string().nullable().optional() }).optional(),
  provincia: z.object({ nombre: z.string().nullable().optional() }).optional(),
});

const georefAddressResponseSchema = z.object({
  direcciones: z.array(georefAddressSchema).default([]),
});

export type GeorefAddressSearchConfig = {
  baseUrl?: string;
  timeoutMs?: number;
};

export type GeorefAddressSearchInput = {
  address: string;
  city?: string;
  state?: string;
  limit?: number;
};

export type GeorefAddressResult = {
  providerId: string;
  label: string;
  displayName: string;
  latitude: number;
  longitude: number;
  streetName: string | null;
  houseNumber: string | null;
  cityName: string | null;
  state: string | null;
  countryCode: 'AR';
};

export class GeorefAddressSearchError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly responseBody: unknown,
  ) {
    super(message);
    this.name = 'GeorefAddressSearchError';
  }
}

function getBaseUrl(baseUrl: string | undefined): string {
  const resolvedBaseUrl = baseUrl ?? 'https://apis.datos.gob.ar/georef/api/v2.0';
  return resolvedBaseUrl.endsWith('/') ? resolvedBaseUrl.slice(0, -1) : resolvedBaseUrl;
}

function buildAddressLabel(streetName: string | null, houseNumber: string | null): string {
  if (streetName && houseNumber) {
    return `${streetName} ${houseNumber}`;
  }

  return streetName ?? houseNumber ?? 'Dirección';
}

const LOWERCASE_NAME_TOKENS = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e']);
const GEOREF_NAME_LOCALE = 'es-AR';

function formatStreetToken(value: string): string {
  const normalizedToken = value.toLocaleLowerCase(GEOREF_NAME_LOCALE);

  if (normalizedToken === 'av') {
    return 'Av.';
  }

  if (LOWERCASE_NAME_TOKENS.has(normalizedToken)) {
    return normalizedToken;
  }

  if (normalizedToken.length <= 2) {
    return normalizedToken.toLocaleUpperCase(GEOREF_NAME_LOCALE);
  }

  return normalizedToken.charAt(0).toLocaleUpperCase(GEOREF_NAME_LOCALE) + normalizedToken.slice(1);
}

function normalizeStreetName(value: string | null | undefined): string | null {
  const trimmedValue = value?.trim();

  if (!trimmedValue) {
    return null;
  }

  return trimmedValue.split(/\s+/).map(formatStreetToken).join(' ');
}

function buildFreeTextAddress(input: GeorefAddressSearchInput): string {
  return [input.address, input.city, input.state]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join(', ');
}

async function parseJsonResponse(response: Response): Promise<unknown> {
  const text = await response.text();
  return text ? JSON.parse(text) : { direcciones: [] };
}

function mapGeorefResponse(responseBody: unknown): GeorefAddressResult[] {
  return georefAddressResponseSchema.parse(responseBody).direcciones.flatMap((address) => {
    const latitude = address.ubicacion?.lat;
    const longitude = address.ubicacion?.lon;

    if (typeof latitude !== 'number' || typeof longitude !== 'number') {
      return [];
    }

    const streetName = normalizeStreetName(address.calle?.nombre);
    const houseNumber =
      typeof address.altura?.valor === 'number' ? String(address.altura.valor) : null;
    const label = buildAddressLabel(streetName, houseNumber);

    return [
      {
        providerId: `georef:${latitude}:${longitude}:${label}`,
        label,
        displayName: address.nomenclatura
          ? (normalizeStreetName(address.nomenclatura) ?? label)
          : label,
        latitude,
        longitude,
        streetName,
        houseNumber,
        cityName: address.localidad_censal?.nombre ?? null,
        state: address.provincia?.nombre ?? null,
        countryCode: 'AR' as const,
      },
    ];
  });
}

async function fetchGeorefAddresses(
  config: GeorefAddressSearchConfig,
  url: URL,
): Promise<GeorefAddressResult[]> {
  const controller = new AbortController();
  const timeoutMs = config.timeoutMs ?? 5000;
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: { 'Accept-Language': 'es-AR' },
      signal: controller.signal,
    });
    const responseBody = await parseJsonResponse(response);

    if (!response.ok) {
      throw new GeorefAddressSearchError(
        'Georef address search request failed',
        response.status,
        responseBody,
      );
    }

    return mapGeorefResponse(responseBody);
  } catch (error) {
    if (error instanceof GeorefAddressSearchError) {
      throw error;
    }

    if (error instanceof Error && error.name === 'AbortError') {
      throw new GeorefAddressSearchError('Georef address search request timed out', 504, {
        timeoutMs,
      });
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function createGeorefAddressUrl(
  config: GeorefAddressSearchConfig,
  input: GeorefAddressSearchInput,
  mode: 'constrained' | 'freeText',
): URL {
  const url = new URL(`${getBaseUrl(config.baseUrl)}/direcciones`);
  url.searchParams.set(
    'direccion',
    mode === 'freeText' ? buildFreeTextAddress(input) : input.address,
  );
  url.searchParams.set('max', String(Math.min(Math.max(input.limit ?? 8, 1), 10)));

  if (mode === 'constrained') {
    if (input.state) {
      url.searchParams.set('provincia', input.state);
    }

    if (input.city) {
      url.searchParams.set('localidad', input.city);
    }
  }

  return url;
}

export async function searchGeorefAddresses(
  config: GeorefAddressSearchConfig,
  input: GeorefAddressSearchInput,
): Promise<GeorefAddressResult[]> {
  const constrainedResults = await fetchGeorefAddresses(
    config,
    createGeorefAddressUrl(config, input, 'constrained'),
  );

  if (constrainedResults.length > 0) {
    return constrainedResults;
  }

  return fetchGeorefAddresses(config, createGeorefAddressUrl(config, input, 'freeText'));
}
