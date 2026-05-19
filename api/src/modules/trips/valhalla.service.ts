import {
  ValhallaRoutingClient,
  type ValhallaRouteLocation,
  type ValhallaRouteResponse,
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
  response: ValhallaRouteResponse;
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

function toValhallaLocation(point: RoutePoint): ValhallaRouteLocation {
  return {
    lat: point.latitude,
    lon: point.longitude,
    type: 'break',
  };
}

export function buildValhallaRoutingClient(): ValhallaRoutingClient {
  if (!env.VALHALLA_BASE_URL) {
    throw new TripRoutingServiceError(
      503,
      'VALHALLA_NOT_CONFIGURED',
      'VALHALLA_BASE_URL is not configured',
    );
  }

  return new ValhallaRoutingClient({
    baseUrl: env.VALHALLA_BASE_URL,
    apiKey: env.VALHALLA_API_KEY,
    timeoutMs: env.VALHALLA_REQUEST_TIMEOUT_MS,
    userAgent: 'Car API / 0.1.0',
  });
}

export async function getValhallaRoute(
  points: [RoutePoint, RoutePoint, ...RoutePoint[]],
): Promise<TripRoute> {
  const response = await buildValhallaRoutingClient().route({
    locations: points.map(toValhallaLocation),
    costing: 'auto',
    units: 'kilometers',
    language: 'es-AR',
  });

  const firstLeg = response.trip.legs[0];
  if (!firstLeg) {
    throw new TripRoutingServiceError(502, 'VALHALLA_ROUTE_EMPTY', 'Valhalla route has no legs');
  }

  return {
    distanceMeters: Math.round(response.trip.summary.length * 1000),
    durationSeconds: Math.round(response.trip.summary.time),
    polyline: firstLeg.shape,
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
  const routed = await getValhallaRoute([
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
