import { z } from 'zod';

export const googleRoutesPolylineSchema = z.object({
  encodedPolyline: z.string().min(1),
});

export const googleRoutesRouteSchema = z.object({
  distanceMeters: z.number().nonnegative(),
  duration: z.string().regex(/^\d+(?:\.\d+)?s$/),
  polyline: googleRoutesPolylineSchema.optional(),
});

export const googleRoutesComputeRoutesResponseSchema = z.object({
  routes: z.array(googleRoutesRouteSchema),
});

export type GoogleRoutesRoute = z.infer<typeof googleRoutesRouteSchema>;
export type GoogleRoutesComputeRoutesResponse = z.infer<
  typeof googleRoutesComputeRoutesResponseSchema
>;

export type GoogleRoutesRoutingPreference = 'TRAFFIC_AWARE' | 'TRAFFIC_AWARE_OPTIMAL';
export type GoogleRoutesTrafficModel = 'BEST_GUESS' | 'PESSIMISTIC' | 'OPTIMISTIC';
