import { z } from 'zod';

export const valhallaRouteLocationSchema = z.object({
  lat: z.number().finite().min(-90).max(90),
  lon: z.number().finite().min(-180).max(180),
  type: z.enum(['break', 'through']).optional(),
});

export const valhallaRouteRequestSchema = z.object({
  locations: z.array(valhallaRouteLocationSchema).min(2),
  costing: z.enum(['auto']).default('auto'),
  units: z.enum(['kilometers', 'miles']).default('kilometers'),
  language: z.string().min(2).optional(),
});

export const valhallaRouteSummarySchema = z.object({
  length: z.number().nonnegative(),
  time: z.number().nonnegative(),
});

export const valhallaRouteLegSchema = z.object({
  shape: z.string().min(1),
  summary: valhallaRouteSummarySchema.optional(),
});

export const valhallaRouteTripSchema = z.object({
  summary: valhallaRouteSummarySchema,
  legs: z.array(valhallaRouteLegSchema).min(1),
});

export const valhallaRouteResponseSchema = z.object({
  trip: valhallaRouteTripSchema,
});

export type ValhallaRouteLocation = z.infer<typeof valhallaRouteLocationSchema>;
export type ValhallaRouteRequest = z.infer<typeof valhallaRouteRequestSchema>;
export type ValhallaRouteSummary = z.infer<typeof valhallaRouteSummarySchema>;
export type ValhallaRouteLeg = z.infer<typeof valhallaRouteLegSchema>;
export type ValhallaRouteTrip = z.infer<typeof valhallaRouteTripSchema>;
export type ValhallaRouteResponse = z.infer<typeof valhallaRouteResponseSchema>;

export type ValhallaRoutingClientConfig = {
  baseUrl: string;
  apiKey?: string;
  timeoutMs?: number;
  userAgent?: string;
};
