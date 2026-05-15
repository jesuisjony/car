import { z } from 'zod';

export const carCatalogMakeSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
});

export const carCatalogModelSchema = z.object({
  id: z.string().uuid(),
  makeId: z.string().uuid(),
  name: z.string().min(1),
});

export const carCatalogMakeListResponseSchema = z.object({
  items: z.array(carCatalogMakeSchema),
  total: z.number().int().nonnegative(),
});

export const carCatalogModelListResponseSchema = z.object({
  items: z.array(carCatalogModelSchema),
  total: z.number().int().nonnegative(),
});

export type CarCatalogMake = z.infer<typeof carCatalogMakeSchema>;
export type CarCatalogModel = z.infer<typeof carCatalogModelSchema>;
export type CarCatalogMakeListResponse = z.infer<typeof carCatalogMakeListResponseSchema>;
export type CarCatalogModelListResponse = z.infer<typeof carCatalogModelListResponseSchema>;
