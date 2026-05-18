import { Elysia, t } from 'elysia';

import { sql } from '../../lib/db';
import { normalizeSearchText } from '../trips/search-text';

type CitySearchRow = {
  id: string;
  name: string;
  admin1Name: string | null;
  countryCode: string;
  population: number | null;
  latitude: number;
  longitude: number;
  similarityScore: number;
};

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

    const items = await sql<CitySearchRow[]>`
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
        similarity(c.search_name, i.q) AS "similarityScore"
      FROM cities c
      CROSS JOIN input i
      WHERE c.search_name LIKE i.q || '%'
        OR c.search_name % i.q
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

    return {
      items: items.map((item) => ({
        id: item.id,
        name: item.name,
        admin1Name: item.admin1Name,
        countryCode: item.countryCode,
        population: item.population,
        latitude: item.latitude,
        longitude: item.longitude,
      })),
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
