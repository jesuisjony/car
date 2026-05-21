import { z } from 'zod';

export const osrmRouteResponseSchema = z.object({
  code: z.string(),
  routes: z.array(
    z.object({
      distance: z.number(),
      duration: z.number(),
      geometry: z.string(),
    }),
  ),
});

export type OsrmRouteResponse = z.infer<typeof osrmRouteResponseSchema>;
