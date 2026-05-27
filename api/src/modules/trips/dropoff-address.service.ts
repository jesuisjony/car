import {
  GeorefAddressSearchError,
  searchGeorefAddresses,
  searchStructuredAddresses,
  type GeorefAddressResult,
  type NominatimAddressResult,
} from '@car/integrations';

import { env } from '../../config/env';
import { sql } from '../../lib/db';

type DestinationCityRow = {
  id: string;
  name: string;
  admin1Name: string | null;
  countryCode: string;
};

const ARGENTINA_CITY_MATCH_LOCALE = 'es-AR';

export type DropoffAddressSearchResult = NominatimAddressResult;

export class TripDropoffAddressServiceError extends Error {
  constructor(
    readonly statusCode: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'TripDropoffAddressServiceError';
  }
}

export function normalizeDropoffAddressQuery(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

function mapGeorefAddressResult(address: GeorefAddressResult): DropoffAddressSearchResult {
  return {
    providerId: address.providerId,
    label: address.label,
    displayName: address.displayName,
    latitude: address.latitude,
    longitude: address.longitude,
    streetName: address.streetName,
    houseNumber: address.houseNumber,
    cityName: address.cityName,
    state: address.state,
    countryCode: address.countryCode,
  };
}

async function getDestinationCity(destinationCityId: string): Promise<DestinationCityRow | null> {
  const rows = await sql<DestinationCityRow[]>`
    SELECT
      id::text AS id,
      name,
      admin1_name AS "admin1Name",
      country_code AS "countryCode"
    FROM cities
    WHERE id = ${destinationCityId}::uuid
    LIMIT 1
  `;

  return rows[0] ?? null;
}

function getFallbackDestinationCity(cityName: string): DestinationCityRow {
  const normalizedCityName = cityName.toLocaleLowerCase(ARGENTINA_CITY_MATCH_LOCALE);

  return {
    id: 'fallback',
    name: cityName,
    admin1Name: normalizedCityName.includes('buenos') ? 'Ciudad Autónoma de Buenos Aires' : null,
    countryCode: 'AR',
  };
}

export async function searchTripDropoffAddresses(input: {
  city?: string;
  destinationCityId?: string;
  query: string;
  limit?: number;
}): Promise<DropoffAddressSearchResult[]> {
  const normalizedQuery = normalizeDropoffAddressQuery(input.query);
  const city = input.destinationCityId
    ? await getDestinationCity(input.destinationCityId)
    : input.city
      ? getFallbackDestinationCity(input.city)
      : null;

  if (!city) {
    throw new TripDropoffAddressServiceError(
      404,
      'DESTINATION_CITY_NOT_FOUND',
      'Destination city not found',
    );
  }

  if (city.countryCode.toUpperCase() === 'AR') {
    try {
      const georefAddresses = await searchGeorefAddresses(
        {
          baseUrl: env.GEOREF_BASE_URL,
          timeoutMs: env.GEOCODING_REQUEST_TIMEOUT_MS,
        },
        {
          address: normalizedQuery,
          city: city.name,
          state: city.admin1Name ?? undefined,
          limit: input.limit,
        },
      );

      if (georefAddresses.length > 0) {
        return georefAddresses.map(mapGeorefAddressResult);
      }
    } catch (error) {
      if (!env.GEOCODING_BASE_URL || !(error instanceof GeorefAddressSearchError)) {
        throw error;
      }
    }
  }

  if (!env.GEOCODING_BASE_URL) {
    throw new TripDropoffAddressServiceError(
      503,
      'GEOCODING_NOT_CONFIGURED',
      'GEOCODING_BASE_URL is not configured',
    );
  }

  const addresses = await searchStructuredAddresses(
    {
      baseUrl: env.GEOCODING_BASE_URL,
      email: env.GEOCODING_EMAIL,
      timeoutMs: env.GEOCODING_REQUEST_TIMEOUT_MS,
      userAgent: 'Car API / 0.1.0',
    },
    {
      street: normalizedQuery,
      city: city.name,
      state: city.admin1Name ?? undefined,
      countryCode: city.countryCode,
      limit: input.limit,
    },
  );

  return addresses.filter(
    (address) => !address.countryCode || address.countryCode === city.countryCode.toUpperCase(),
  );
}
