import { Elysia, t } from 'elysia';

import { demoCitySearchItems, type DemoCitySearchItem } from '../../fixtures/demo-data';
import { sql } from '../../lib/db';
import { normalizeSearchText } from '../trips/search-text';

type CitySearchItem = {
  id: string;
  name: string;
  admin1Name: string | null;
  countryCode: string;
  population: number | null;
  latitude: number;
  longitude: number;
};

type CitySearchRow = CitySearchItem & {
  similarityScore: number;
  featureCode: string | null;
};

const CITY_FEATURE_CODES = new Set([
  'PPL',
  'PPLA',
  'PPLA2',
  'PPLA3',
  'PPLA4',
  'PPLA5',
  'PPLC',
  'PPLG',
  'PPLL',
]);

function isCityFeatureCode(code: string | null | undefined): boolean {
  if (!code) return false;
  return CITY_FEATURE_CODES.has(code);
}

function searchDemoCities(query: string, limit: number): DemoCitySearchItem[] {
  const normalizedQuery = normalizeSearchText(query);

  if (normalizedQuery.length < 2) {
    return [];
  }

  return demoCitySearchItems
    .filter((item) => isCityFeatureCode(item.featureCode))
    .map((item) => ({
      item,
      searchName: normalizeSearchText([item.name, item.admin1Name, item.countryCode].join(' ')),
    }))
    .filter(({ searchName }) => searchName.includes(normalizedQuery))
    .sort((left, right) => {
      const leftExact = left.searchName === normalizedQuery ? 0 : 1;
      const rightExact = right.searchName === normalizedQuery ? 0 : 1;

      if (leftExact !== rightExact) {
        return leftExact - rightExact;
      }

      const leftPrefix = left.searchName.startsWith(normalizedQuery) ? 0 : 1;
      const rightPrefix = right.searchName.startsWith(normalizedQuery) ? 0 : 1;

      if (leftPrefix !== rightPrefix) {
        return leftPrefix - rightPrefix;
      }

      const leftCountry = left.item.countryCode === 'AR' ? 0 : 1;
      const rightCountry = right.item.countryCode === 'AR' ? 0 : 1;

      if (leftCountry !== rightCountry) {
        return leftCountry - rightCountry;
      }

      const populationDelta = (right.item.population ?? 0) - (left.item.population ?? 0);

      if (populationDelta !== 0) {
        return populationDelta;
      }

      return left.item.name.localeCompare(right.item.name, 'es-AR');
    })
    .slice(0, limit)
    .map(({ item }) => item);
}

export const citiesRoutes = new Elysia({ prefix: '/cities' }).get(
  '/search',
  async ({ query }) => {
    const normalizedQuery = normalizeSearchText(query.q);
    const limit = Math.min(Math.max(Number(query.limit ?? '8'), 1), 10);

    if (normalizedQuery.length < 2) {
      return {
        items: [],
        total: 0,
      };
    }

    let items: CitySearchItem[] = [];

    try {
      const databaseItems = await sql<CitySearchRow[]>`
        WITH input AS (
          SELECT ${normalizedQuery}::text AS q
        )
        SELECT
          c.id::text AS id,
          c.name,
          c.admin1_name AS "admin1Name",
          c.country_code AS "countryCode",
          c.population,
          c.latitude,
          c.longitude,
          c.feature_code AS "featureCode",
          similarity(c.search_name, i.q) AS "similarityScore"
        FROM cities c
        CROSS JOIN input i
        WHERE (c.search_name LIKE i.q || '%' OR c.search_name % i.q)
          AND c.feature_code IS NOT NULL
          AND c.feature_code <> 'PPLX'
        ORDER BY
          CASE
            WHEN c.search_name = i.q THEN 0
            WHEN c.search_name LIKE i.q || '%' THEN 1
            WHEN c.country_code = 'AR' THEN 2
            ELSE 3
          END ASC,
          similarity(c.search_name, i.q) DESC,
          CASE
            WHEN c.country_code = 'AR' THEN 0
            ELSE 1
          END ASC,
          c.population DESC NULLS LAST,
          c.name ASC
        LIMIT ${limit}
      `;

      items = databaseItems.map((row) => ({
        id: row.id,
        name: row.name,
        admin1Name: row.admin1Name,
        countryCode: row.countryCode,
        population: row.population,
        latitude: row.latitude,
        longitude: row.longitude,
      }));
    } catch {
      items = [];
    }

    if (items.length === 0) {
      items = searchDemoCities(normalizedQuery, limit);
    }

    return {
      items,
      total: items.length,
    };
  },
  {
    query: t.Object({
      q: t.String({ minLength: 2 }),
      limit: t.Optional(t.String()),
    }),
  },
);
