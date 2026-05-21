import { Elysia, t } from 'elysia';

import { buildWhatsAppRideLink } from '@car/integrations-ar';
import { ridePublishSchema, type RidePublishInput, type VehicleSummary } from '@car/shared';

import {
  captureApiEvent,
  captureApiException,
  getApiAnalyticsContext,
  getApiBooleanFeatureFlag,
} from '../../lib/analytics';
import { sql } from '../../lib/db';
import { auth } from '../auth/better-auth';
import { normalizeSearchText } from '../trips/search-text';
import { computeCanDrive } from '../verification/service';
import { decodePolyline } from '../trips/route-geometry';
import { getOsrmRoute } from '../trips/routing.service';
import {
  createDemoRideMapGeometry,
  demoRides,
  demoRideDetails,
  resolveDemoUserById,
  resolveDemoCityCoords,
} from '../../fixtures/demo-data';

const osrmRouteCache = new Map<string, Array<{ latitude: number; longitude: number }>>();
const osrmRouteRequests = new Map<
  string,
  Promise<Array<{ latitude: number; longitude: number }> | null>
>();
const osrmRouteFailures = new Map<string, number>();
const OSRM_ROUTE_FAILURE_RETRY_MS = 5 * 60 * 1000;

function getRouteCacheKey(originCity: string, destinationCity: string): string {
  return `${originCity}::${destinationCity}`;
}

function getCachedRouteCoordinates(
  originCity: string,
  destinationCity: string,
): Array<{ latitude: number; longitude: number }> | null {
  return osrmRouteCache.get(getRouteCacheKey(originCity, destinationCity)) ?? null;
}

function shouldRetryOsrmRoute(cacheKey: string): boolean {
  const failedAt = osrmRouteFailures.get(cacheKey);

  if (!failedAt) {
    return true;
  }

  return Date.now() - failedAt >= OSRM_ROUTE_FAILURE_RETRY_MS;
}

function describeRoutingError(error: unknown): string {
  if (!(error instanceof Error)) {
    return 'unknown error';
  }

  const statusCode =
    typeof error === 'object' && error !== null && 'statusCode' in error
      ? (error as { statusCode?: unknown }).statusCode
      : undefined;
  const statusSuffix = typeof statusCode === 'number' ? ` (${statusCode})` : '';

  return `${error.message}${statusSuffix}`;
}

function warmRouteCoordinates(originCity: string, destinationCity: string): void {
  if (process.env.NODE_ENV === 'test') {
    return;
  }

  const cacheKey = getRouteCacheKey(originCity, destinationCity);

  if (
    osrmRouteCache.has(cacheKey) ||
    osrmRouteRequests.has(cacheKey) ||
    !shouldRetryOsrmRoute(cacheKey)
  ) {
    return;
  }

  const request = (async () => {
    try {
      const origin = resolveDemoCityCoords(originCity);
      const destination = resolveDemoCityCoords(destinationCity);

      const route = await getOsrmRoute([
        { latitude: origin.latitude, longitude: origin.longitude },
        { latitude: destination.latitude, longitude: destination.longitude },
      ]);

      const coordinates = decodePolyline(route.polyline);
      osrmRouteCache.set(cacheKey, coordinates);
      osrmRouteFailures.delete(cacheKey);
      return coordinates;
    } catch (error) {
      osrmRouteFailures.set(cacheKey, Date.now());
      console.warn(
        `[rides] OSRM route unavailable for ${originCity} -> ${destinationCity}: ${describeRoutingError(
          error,
        )}`,
      );
      return null;
    } finally {
      osrmRouteRequests.delete(cacheKey);
    }
  })();

  osrmRouteRequests.set(cacheKey, request);
}

function warmRouteCoordinatesForRides(
  rides: Array<{ originCity: string; destinationCity: string }>,
): void {
  const routeKeys = new Set<string>();

  for (const ride of rides) {
    const cacheKey = getRouteCacheKey(ride.originCity, ride.destinationCity);

    if (routeKeys.has(cacheKey)) {
      continue;
    }

    routeKeys.add(cacheKey);
    warmRouteCoordinates(ride.originCity, ride.destinationCity);
  }
}

const luggageCapacityType = t.Object({
  small: t.Number({ minimum: 0, maximum: 20 }),
  medium: t.Number({ minimum: 0, maximum: 20 }),
  large: t.Number({ minimum: 0, maximum: 20 }),
});

type SessionUser = {
  id: string;
  email?: string | null;
  name?: string | null;
  fullName?: string | null;
};

async function resolveSessionUser(request: Request): Promise<SessionUser | null> {
  const session = await auth.api.getSession({ headers: request.headers });
  return session?.user ?? null;
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

function resolveDriverDisplay(user: SessionUser): {
  driverId: string;
  driverName: string;
  driverInitials: string;
  driverRating?: number;
  vehicle?: VehicleSummary;
} {
  const demoUser = resolveDemoUserById(user.id);
  const driverName = demoUser?.name ?? user.fullName ?? user.name ?? 'Conductor';

  return {
    driverId: user.id,
    driverName,
    driverInitials: demoUser?.initials ?? getInitials(driverName),
    driverRating: demoUser?.rating,
    vehicle: demoUser?.vehicle,
  };
}

function resolveDemoRideVehicle(driverId: string | undefined): VehicleSummary | undefined {
  return driverId ? resolveDemoUserById(driverId)?.vehicle : undefined;
}

function matchesRideCityFilter(city: string, query: string | undefined): boolean {
  const normalizedQuery = normalizeSearchText(query ?? '');

  if (!normalizedQuery) {
    return true;
  }

  return normalizeSearchText(city).includes(normalizedQuery);
}

function calculateDistanceMeters(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number },
): number {
  const earthRadiusMeters = 6_371_000;
  const latitudeDeltaRadians = ((to.latitude - from.latitude) * Math.PI) / 180;
  const longitudeDeltaRadians = ((to.longitude - from.longitude) * Math.PI) / 180;
  const fromLatitudeRadians = (from.latitude * Math.PI) / 180;
  const toLatitudeRadians = (to.latitude * Math.PI) / 180;

  const a =
    Math.sin(latitudeDeltaRadians / 2) * Math.sin(latitudeDeltaRadians / 2) +
    Math.cos(fromLatitudeRadians) *
      Math.cos(toLatitudeRadians) *
      Math.sin(longitudeDeltaRadians / 2) *
      Math.sin(longitudeDeltaRadians / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(earthRadiusMeters * c);
}

function buildNearbyRideItemsFromDemo(input: {
  latitude: number;
  longitude: number;
  radiusMeters: number;
  limit: number;
}) {
  const searchOrigin = {
    latitude: input.latitude,
    longitude: input.longitude,
  };

  return demoRides
    .map((ride) => {
      const originCoords =
        ride.originCoords ??
        createDemoRideMapGeometry(ride.originCity, ride.destinationCity).originCoords;
      const destinationCoords =
        ride.destinationCoords ??
        createDemoRideMapGeometry(ride.originCity, ride.destinationCity).destinationCoords;
      const distanceMeters = calculateDistanceMeters(searchOrigin, originCoords);

      return {
        id: ride.id,
        originCity: ride.originCity,
        destinationCity: ride.destinationCity,
        departureAt: ride.departureAt,
        seatPriceArsCents: ride.seatPriceArsCents,
        luggageCapacity: ride.luggageCapacity,
        distanceMeters,
        availableSeats: ride.availableSeats,
        destinationCoords,
        originCoords,
        driverId: ride.driverId,
        driverName: ride.driverName,
        driverInitials: ride.driverInitials?.toUpperCase(),
        vehicle: ride.vehicle ?? resolveDemoRideVehicle(ride.driverId),
      };
    })
    .filter((ride) => ride.distanceMeters <= input.radiusMeters)
    .sort((left, right) => left.distanceMeters - right.distanceMeters)
    .slice(0, input.limit);
}

export const ridesRoutes = new Elysia({ prefix: '/rides' })
  .get(
    '/',
    async ({ query }) => {
      const filtered = demoRides.filter(
        (ride) =>
          matchesRideCityFilter(ride.originCity, query.origin) &&
          matchesRideCityFilter(ride.destinationCity, query.destination),
      );

      const items = filtered.map((ride) => ({
        ...ride,
        vehicle: ride.vehicle ?? resolveDemoRideVehicle(ride.driverId),
        routeCoordinates:
          getCachedRouteCoordinates(ride.originCity, ride.destinationCity) ?? ride.routeCoordinates,
      }));
      warmRouteCoordinatesForRides(filtered);

      return {
        items,
        total: items.length,
      };
    },
    {
      query: t.Object({
        origin: t.Optional(t.String()),
        destination: t.Optional(t.String()),
      }),
    },
  )
  .get(
    '/:id',
    async ({ params, status }) => {
      const ride = demoRideDetails.get(params.id) ?? demoRides.find((r) => r.id === params.id);

      if (!ride) {
        return status(404, { message: 'Ride not found' });
      }

      const routeCoordinates = getCachedRouteCoordinates(ride.originCity, ride.destinationCity);
      warmRouteCoordinates(ride.originCity, ride.destinationCity);

      return {
        ride: {
          ...ride,
          vehicle: resolveDemoRideVehicle(ride.driverId),
          routeCoordinates: routeCoordinates ?? ride.routeCoordinates,
        },
      };
    },
    {
      params: t.Object({
        id: t.String({ minLength: 1 }),
      }),
    },
  )
  .get(
    '/nearby',
    async ({ query, request, status }) => {
      const analyticsContext = getApiAnalyticsContext(request, 'rides-nearby-anonymous');
      const latitude = Number(query.latitude);
      const longitude = Number(query.longitude);
      const radiusMeters = Number(query.radiusMeters);
      const limit = Number(query.limit);
      const maxResults = Number.isNaN(limit) || limit <= 0 ? 25 : Math.min(limit, 100);

      if (
        Number.isNaN(latitude) ||
        Number.isNaN(longitude) ||
        Number.isNaN(radiusMeters) ||
        radiusMeters <= 0
      ) {
        return status(400, {
          message: 'Invalid geospatial query params',
        });
      }

      const buildDemoFallbackPayload = () => {
        const items = buildNearbyRideItemsFromDemo({
          latitude,
          longitude,
          radiusMeters,
          limit: maxResults,
        });

        return {
          items,
          total: items.length,
        };
      };

      try {
        const rides = await sql<
          Array<{
            id: string;
            originCity: string;
            destinationCity: string;
            departureAt: string;
            seatPriceArsCents: number;
            luggageSmallCount: number;
            luggageMediumCount: number;
            luggageLargeCount: number;
            availableSeats: number;
            distanceMeters: number;
            destinationLatitude: number;
            destinationLongitude: number;
            originLatitude: number;
            originLongitude: number;
            driverId: string;
            driverName: string;
            driverInitials: string;
          }>
        >`
          SELECT
            r.id::text AS id,
            r.origin_city AS "originCity",
            r.destination_city AS "destinationCity",
            r.departure_at::text AS "departureAt",
            r.seat_price_ars_cents AS "seatPriceArsCents",
            r.luggage_small_count AS "luggageSmallCount",
            r.luggage_medium_count AS "luggageMediumCount",
            r.luggage_large_count AS "luggageLargeCount",
            r.available_seats AS "availableSeats",
            ST_Distance(
              r.origin_geom,
              ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography
            )::int AS "distanceMeters",
            ST_Y(r.destination_geom::geometry) AS "destinationLatitude",
            ST_X(r.destination_geom::geometry) AS "destinationLongitude",
            ST_Y(r.origin_geom::geometry) AS "originLatitude",
            ST_X(r.origin_geom::geometry) AS "originLongitude",
            u.id::text AS "driverId",
            u.full_name AS "driverName",
            LEFT(u.full_name, 2) AS "driverInitials"
          FROM rides r
          LEFT JOIN users u ON u.id = r.driver_user_id
          WHERE ST_DWithin(
            r.origin_geom,
            ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography,
            ${radiusMeters}
          )
          ORDER BY "distanceMeters" ASC
          LIMIT ${maxResults}
        `;

        const items =
          rides.length > 0
            ? rides.map((ride) => ({
                id: ride.id,
                originCity: ride.originCity,
                destinationCity: ride.destinationCity,
                departureAt: ride.departureAt,
                seatPriceArsCents: ride.seatPriceArsCents,
                luggageCapacity: {
                  small: ride.luggageSmallCount,
                  medium: ride.luggageMediumCount,
                  large: ride.luggageLargeCount,
                },
                distanceMeters: ride.distanceMeters,
                availableSeats: ride.availableSeats,
                destinationCoords: {
                  latitude: Number(ride.destinationLatitude),
                  longitude: Number(ride.destinationLongitude),
                },
                originCoords: {
                  latitude: Number(ride.originLatitude),
                  longitude: Number(ride.originLongitude),
                },
                driverId: ride.driverId,
                driverName: ride.driverName,
                driverInitials: ride.driverInitials?.toUpperCase(),
                vehicle: resolveDemoRideVehicle(ride.driverId),
              }))
            : buildDemoFallbackPayload().items;

        const shouldCaptureSearchInsights = await getApiBooleanFeatureFlag(
          'enableRidesNearbyInsights',
          analyticsContext.distinctId,
        );

        if (shouldCaptureSearchInsights) {
          captureApiEvent({
            ...analyticsContext,
            event: 'rides searched',
            properties: {
              radiusMeters,
              resultCount: items.length,
              hasLimit: !Number.isNaN(limit) && limit > 0,
            },
            sendFeatureFlags: true,
          });
        }

        return {
          items,
          total: items.length,
        };
      } catch (error) {
        captureApiException(
          error,
          analyticsContext.distinctId,
          {
            route: '/rides/nearby',
          },
          analyticsContext.sessionId,
        );

        return buildDemoFallbackPayload();
      }
    },
    {
      query: t.Object({
        latitude: t.String(),
        longitude: t.String(),
        radiusMeters: t.String(),
        limit: t.Optional(t.String()),
      }),
    },
  )
  .post(
    '/',
    async ({ body, request, status }) => {
      const actorUser = await resolveSessionUser(request);

      if (!actorUser) {
        return status(401, {
          message: 'Unauthorized',
        });
      }

      const publishEnabled = await getApiBooleanFeatureFlag('enableRidePublishFlow', actorUser.id);

      if (!publishEnabled) {
        return status(503, {
          message: 'Ride publish flow is temporarily disabled',
        });
      }

      const canDrive = await computeCanDrive(actorUser.id);

      if (!canDrive.canDrive) {
        return status(403, {
          message:
            canDrive.requiredAction ??
            'You must complete Argentine driver license verification before publishing a trip.',
          code: canDrive.reasonCode,
        });
      }

      const payload = ridePublishSchema.parse(body) as RidePublishInput;
      const driverDisplay = resolveDriverDisplay(actorUser);
      const ride = {
        id: `ride-${Date.now()}`,
        originCity: payload.originCity,
        destinationCity: payload.destinationCity,
        departureAt: payload.departureAt,
        availableSeats: payload.availableSeats,
        luggageCapacity: payload.luggageCapacity,
        seatPriceArsCents: payload.seatPriceArsCents,
        ...driverDisplay,
        ...createDemoRideMapGeometry(payload.originCity, payload.destinationCity),
      };
      demoRides.unshift(ride);

      captureApiEvent({
        distinctId: actorUser.id,
        event: 'ride created',
        properties: {
          originCity: ride.originCity,
          destinationCity: ride.destinationCity,
          availableSeats: ride.availableSeats,
          luggageSmallCount: ride.luggageCapacity.small,
          luggageMediumCount: ride.luggageCapacity.medium,
          luggageLargeCount: ride.luggageCapacity.large,
          seatPriceArsCents: ride.seatPriceArsCents,
        },
        sendFeatureFlags: true,
      });

      return {
        ride,
        coordinationLink: buildWhatsAppRideLink('5493410000000', {
          originCity: ride.originCity,
          destinationCity: ride.destinationCity,
          rideId: ride.id,
        }),
      };
    },
    {
      body: t.Object({
        originCity: t.String({ minLength: 2 }),
        destinationCity: t.String({ minLength: 2 }),
        departureAt: t.String(),
        seatPriceArsCents: t.Number({ minimum: 1 }),
        availableSeats: t.Number({ minimum: 1, maximum: 8 }),
        luggageCapacity: luggageCapacityType,
      }),
    },
  );
