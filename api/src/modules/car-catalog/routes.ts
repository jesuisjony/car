import { Elysia, t } from 'elysia';

import { carCatalogMakeListResponseSchema, carCatalogModelListResponseSchema } from '@car/shared';

import {
  listCatalogMakes,
  listCatalogModelsByMakeId,
  listCatalogModelsByMakeName,
} from './service';

export const carCatalogRoutes = new Elysia({ prefix: '/car-catalog' })
  .get('/makes', async () => {
    const items = await listCatalogMakes();

    return carCatalogMakeListResponseSchema.parse({
      items,
      total: items.length,
    });
  })
  .get(
    '/models',
    async ({ query, status }) => {
      if (!query.makeId && !query.make) {
        return status(400, {
          message: 'Either makeId or make query param is required',
        });
      }

      const items = query.makeId
        ? await listCatalogModelsByMakeId(query.makeId)
        : await listCatalogModelsByMakeName(query.make ?? '');

      return carCatalogModelListResponseSchema.parse({
        items,
        total: items.length,
      });
    },
    {
      query: t.Object({
        makeId: t.Optional(t.String({ format: 'uuid' })),
        make: t.Optional(t.String()),
      }),
    },
  );
