import { OsrmRoutingClient, type OsrmRouteResponse } from '@car/integrations';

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
