import {
  GoogleRoutesClient,
  type GoogleRoutesComputeRoutesResponse,
  OsrmRoutingClient,
  type OsrmRouteResponse,
} from '@car/integrations';

import { env } from '../../config/env';

export type RoutePoint = {
  latitude: number;
  longitude: number;
};

export type TripRoute = {
  distanceMeters: number;
  durationSeconds: number;
  polyline: string;
  response: OsrmRouteResponse;
};

export type RouteMetrics = {
  distanceMeters: number;
  durationSeconds: number;
  response: GoogleRoutesComputeRoutesResponse | OsrmRouteResponse;
  provider: 'google_routes' | 'osrm';
};

export class TripRoutingServiceError extends Error {
  constructor(
    readonly statusCode: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'TripRoutingServiceError';
  }
}

function buildOsrmRoutingClient(): OsrmRoutingClient {
  if (!env.ROUTING_BASE_URL) {
    throw new TripRoutingServiceError(
      503,
      'ROUTING_NOT_CONFIGURED',
      'ROUTING_BASE_URL is not configured',
    );
  }

  return new OsrmRoutingClient({
    baseUrl: env.ROUTING_BASE_URL,
    timeoutMs: env.ROUTING_REQUEST_TIMEOUT_MS,
    userAgent: 'Car API / 0.1.0',
  });
}

function buildGoogleRoutesClient(): GoogleRoutesClient | null {
  if (!env.GOOGLE_ROUTES_API_KEY) {
    return null;
  }

  return new GoogleRoutesClient({
    apiKey: env.GOOGLE_ROUTES_API_KEY,
    baseUrl: env.GOOGLE_ROUTES_BASE_URL,
    languageCode: env.GOOGLE_ROUTES_LANGUAGE_CODE,
    timeoutMs: env.ROUTING_REQUEST_TIMEOUT_MS,
    userAgent: 'Car API / 0.1.0',
  });
}

function parseGoogleDurationSeconds(duration: string): number {
  return Math.max(1, Math.round(Number.parseFloat(duration.replace(/s$/, ''))));
}

export async function getOsrmRoute(
  points: [RoutePoint, RoutePoint, ...RoutePoint[]],
): Promise<TripRoute> {
  const response = await buildOsrmRoutingClient().route({
    coordinates: points,
  });

  const firstRoute = response.routes[0];
  if (!firstRoute) {
    throw new TripRoutingServiceError(502, 'ROUTING_ROUTE_EMPTY', 'OSRM route has no routes');
  }

  return {
    distanceMeters: Math.round(firstRoute.distance),
    durationSeconds: Math.round(firstRoute.duration),
    polyline: firstRoute.geometry,
    response,
  };
}

export async function getTrafficAwareRouteMetrics(input: {
  origin: RoutePoint;
  destination: RoutePoint;
  departureAt?: Date;
}): Promise<RouteMetrics> {
  const googleRoutes = buildGoogleRoutesClient();

  if (googleRoutes) {
    const response = await googleRoutes.computeRoutes({
      origin: input.origin,
      destination: input.destination,
      departureTime: input.departureAt,
      routingPreference: 'TRAFFIC_AWARE_OPTIMAL',
      trafficModel: env.GOOGLE_ROUTES_TRAFFIC_MODEL,
    });
    const firstRoute = response.routes[0];

    if (!firstRoute) {
      throw new TripRoutingServiceError(
        502,
        'GOOGLE_ROUTES_ROUTE_EMPTY',
        'Google Routes response has no routes',
      );
    }

    return {
      distanceMeters: Math.round(firstRoute.distanceMeters),
      durationSeconds: parseGoogleDurationSeconds(firstRoute.duration),
      response,
      provider: 'google_routes',
    };
  }

  const fallbackRoute = await getOsrmRoute([input.origin, input.destination]);

  return {
    distanceMeters: fallbackRoute.distanceMeters,
    durationSeconds: fallbackRoute.durationSeconds,
    response: fallbackRoute.response,
    provider: 'osrm',
  };
}

export async function calculateDetour(options: {
  baseDistanceMeters: number;
  baseDurationSeconds: number;
  origin: RoutePoint;
  pickup: RoutePoint;
  dropoff: RoutePoint;
  destination: RoutePoint;
}): Promise<{
  distanceMeters: number;
  durationSeconds: number;
}> {
  const routed = await getOsrmRoute([
    options.origin,
    options.pickup,
    options.dropoff,
    options.destination,
  ]);

  return {
    distanceMeters: routed.distanceMeters - options.baseDistanceMeters,
    durationSeconds: routed.durationSeconds - options.baseDurationSeconds,
  };
}
