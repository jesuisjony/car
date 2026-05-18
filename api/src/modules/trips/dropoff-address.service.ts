import { searchStructuredAddresses, type NominatimAddressResult } from '@car/integrations';

import { env } from '../../config/env';
import { sql } from '../../lib/db';

type DestinationCityRow = {
  id: string;
  name: string;
  admin1Name: string | null;
  countryCode: string;
};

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

export async function searchTripDropoffAddresses(input: {
  destinationCityId: string;
  query: string;
  limit?: number;
}): Promise<DropoffAddressSearchResult[]> {
  const normalizedQuery = normalizeDropoffAddressQuery(input.query);
  const city = await getDestinationCity(input.destinationCityId);

  if (!city) {
    throw new TripDropoffAddressServiceError(
      404,
      'DESTINATION_CITY_NOT_FOUND',
      'Destination city not found',
    );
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
