import { Elysia, t } from 'elysia';

import { buildWhatsAppRideLink } from '@car/integrations';
import {
  ridePublishSchema,
  type LatLng,
  type LuggageCapacity,
  type RidePublishInput,
  type TripPreferences,
  type VehicleSummary,
} from '@car/shared';

import { captureApiEvent, captureApiException, getApiAnalyticsContext } from '../../lib/analytics';
import { db, sql } from '../../lib/db';
import { auth } from '../auth/better-auth';
import { normalizeSearchText } from '../trips/search-text';
import { computeCanDrive } from '../verification/service';
import { decodePolyline } from '../trips/route-geometry';
import { getOsrmRoute, getTrafficAwareRouteMetrics } from '../trips/routing.service';
import { driverPreferences, rides, tripParticipants, trips } from '../../db/schema';
import {
  createDemoRideMapGeometry,
  createRouteLineStringWkt,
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

const tripPreferencesType = t.Object({
  smoking: t.Boolean(),
  children: t.Boolean(),
  pets: t.Boolean(),
});

type SessionUser = {
  id: string;
  email?: string | null;
  name?: string | null;
  fullName?: string | null;
};

type RideItem = {
  id: string;
  originCity: string;
  destinationCity: string;
  departureAt: string;
  seatPriceArsCents: number;
  luggageCapacity: LuggageCapacity;
  tripPreferences: TripPreferences;
  availableSeats: number;
  destinationCoords: LatLng;
  originCoords: LatLng;
  routeCoordinates?: LatLng[];
  driverId?: string;
  driverName?: string;
  driverInitials?: string;
  driverRating?: number;
  vehicle?: VehicleSummary;
  duration?: string;
};

type PersistedRideRow = {
  id: string;
  originCity: string;
  destinationCity: string;
  departureAt: string;
  seatPriceArsCents: number;
  luggageSmallCount: number;
  luggageMediumCount: number;
  luggageLargeCount: number;
  smokingAllowed: boolean;
  childrenAllowed: boolean;
  petsAllowed: boolean;
  availableSeats: number;
  destinationLatitude: number;
  destinationLongitude: number;
  originLatitude: number;
  originLongitude: number;
  driverId: string;
  driverName: string;
  driverInitials: string;
  routeDurationSeconds: number | null;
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

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function calculateApproxRouteMetrics(
  originCoords: LatLng,
  destinationCoords: LatLng,
): {
  distanceMeters: number;
  durationSeconds: number;
} {
  const distanceMeters = calculateDistanceMeters(originCoords, destinationCoords);
  return {
    distanceMeters,
    durationSeconds: Math.max(60, Math.round(distanceMeters / 22.2)),
  };
}

function formatDuration(seconds: number): string {
  const totalMinutes = Math.max(1, Math.round(seconds / 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) {
    return `${minutes} min`;
  }

  if (minutes === 0) {
    return `${hours} h`;
  }

  return `${hours} h ${minutes} min`;
}

const fallbackDemoRideDurationByDestination: Record<string, string> = {
  'La Plata': '1 h 5 min',
  Pinamar: '4 h 45 min',
  Pilar: '50 min',
  'Mar del Plata': '5 h',
  'Mar de Ajo': '4 h 30 min',
  Rosario: '4 h',
  'Santa Fe': '5 h 30 min',
};

function getDemoRideDuration(ride: {
  id: string;
  destinationCity: string;
  duration?: string;
}): string {
  return (
    ride.duration ??
    demoRideDetails.get(ride.id)?.duration ??
    fallbackDemoRideDurationByDestination[ride.destinationCity] ??
    '1 h'
  );
}

function mapPersistedRideRow(row: PersistedRideRow): RideItem {
  const originCoords = {
    latitude: Number(row.originLatitude),
    longitude: Number(row.originLongitude),
  };
  const destinationCoords = {
    latitude: Number(row.destinationLatitude),
    longitude: Number(row.destinationLongitude),
  };
  const fallbackRouteMetrics = calculateApproxRouteMetrics(originCoords, destinationCoords);
  const routeDurationSeconds = row.routeDurationSeconds ?? fallbackRouteMetrics.durationSeconds;

  return {
    id: row.id,
    originCity: row.originCity,
    destinationCity: row.destinationCity,
    departureAt: row.departureAt,
    seatPriceArsCents: row.seatPriceArsCents,
    luggageCapacity: {
      small: row.luggageSmallCount,
      medium: row.luggageMediumCount,
      large: row.luggageLargeCount,
    },
    tripPreferences: {
      smoking: row.smokingAllowed,
      children: row.childrenAllowed,
      pets: row.petsAllowed,
    },
    availableSeats: row.availableSeats,
    destinationCoords,
    originCoords,
    driverId: row.driverId,
    driverName: row.driverName,
    driverInitials: row.driverInitials?.toUpperCase(),
    vehicle: resolveDemoRideVehicle(row.driverId),
    duration: formatDuration(routeDurationSeconds),
    routeCoordinates: createDemoRideMapGeometry(row.originCity, row.destinationCity)
      .routeCoordinates,
  };
}

async function listPersistedRides(input: {
  origin?: string;
  destination?: string;
  limit?: number;
}): Promise<RideItem[]> {
  const originFilter = input.origin ? `%${normalizeSearchText(input.origin)}%` : null;
  const destinationFilter = input.destination
    ? `%${normalizeSearchText(input.destination)}%`
    : null;

  const rows = await sql<PersistedRideRow[]>`
    SELECT
      r.id::text AS id,
      r.origin_city AS "originCity",
      r.destination_city AS "destinationCity",
      r.departure_at::text AS "departureAt",
      r.seat_price_ars_cents AS "seatPriceArsCents",
      r.luggage_small_count AS "luggageSmallCount",
      r.luggage_medium_count AS "luggageMediumCount",
      r.luggage_large_count AS "luggageLargeCount",
      r.smoking_allowed AS "smokingAllowed",
      r.children_allowed AS "childrenAllowed",
      r.pets_allowed AS "petsAllowed",
      r.available_seats AS "availableSeats",
      ST_Y(r.destination_geom::geometry) AS "destinationLatitude",
      ST_X(r.destination_geom::geometry) AS "destinationLongitude",
      ST_Y(r.origin_geom::geometry) AS "originLatitude",
      ST_X(r.origin_geom::geometry) AS "originLongitude",
      u.id::text AS "driverId",
      u.full_name AS "driverName",
      LEFT(u.full_name, 2) AS "driverInitials",
      t.route_duration_seconds AS "routeDurationSeconds"
    FROM rides r
    LEFT JOIN users u ON u.id = r.driver_user_id
    LEFT JOIN trips t ON t.driver_user_id = r.driver_user_id
      AND t.departure_at = r.departure_at
      AND t.pickup_point_name = r.origin_city
      AND t.dropoff_point_name = r.destination_city
    WHERE (${originFilter}::text IS NULL OR lower(r.origin_city) LIKE ${originFilter})
      AND (${destinationFilter}::text IS NULL OR lower(r.destination_city) LIKE ${destinationFilter})
      AND r.available_seats > 0
    ORDER BY r.departure_at ASC
    LIMIT ${input.limit ?? 50}
  `;

  return rows.map(mapPersistedRideRow);
}

async function getPersistedRide(id: string): Promise<RideItem | null> {
  if (!isUuid(id)) {
    return null;
  }

  const rows = await sql<PersistedRideRow[]>`
    SELECT
      r.id::text AS id,
      r.origin_city AS "originCity",
      r.destination_city AS "destinationCity",
      r.departure_at::text AS "departureAt",
      r.seat_price_ars_cents AS "seatPriceArsCents",
      r.luggage_small_count AS "luggageSmallCount",
      r.luggage_medium_count AS "luggageMediumCount",
      r.luggage_large_count AS "luggageLargeCount",
      r.smoking_allowed AS "smokingAllowed",
      r.children_allowed AS "childrenAllowed",
      r.pets_allowed AS "petsAllowed",
      r.available_seats AS "availableSeats",
      ST_Y(r.destination_geom::geometry) AS "destinationLatitude",
      ST_X(r.destination_geom::geometry) AS "destinationLongitude",
      ST_Y(r.origin_geom::geometry) AS "originLatitude",
      ST_X(r.origin_geom::geometry) AS "originLongitude",
      u.id::text AS "driverId",
      u.full_name AS "driverName",
      LEFT(u.full_name, 2) AS "driverInitials",
      t.route_duration_seconds AS "routeDurationSeconds"
    FROM rides r
    LEFT JOIN users u ON u.id = r.driver_user_id
    LEFT JOIN trips t ON t.driver_user_id = r.driver_user_id
      AND t.departure_at = r.departure_at
      AND t.pickup_point_name = r.origin_city
      AND t.dropoff_point_name = r.destination_city
    WHERE r.id = ${id}::uuid
    LIMIT 1
  `;

  return rows[0] ? mapPersistedRideRow(rows[0]) : null;
}

function matchesRideCityFilter(city: string, query: string | undefined): boolean {
  const normalizedQuery = normalizeSearchText(query ?? '');

  if (!normalizedQuery) {
    return true;
  }

  return normalizeSearchText(city).includes(normalizedQuery);
}

function hasAvailableRideSeats(ride: { availableSeats: number }): boolean {
  return ride.availableSeats > 0;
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
    .filter(hasAvailableRideSeats)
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
        tripPreferences: ride.tripPreferences,
        distanceMeters,
        availableSeats: ride.availableSeats,
        destinationCoords,
        originCoords,
        driverId: ride.driverId,
        driverName: ride.driverName,
        driverInitials: ride.driverInitials?.toUpperCase(),
        vehicle: ride.vehicle ?? resolveDemoRideVehicle(ride.driverId),
        duration: getDemoRideDuration(ride),
      };
    })
    .filter((ride) => ride.distanceMeters <= input.radiusMeters)
    .sort((left, right) => left.distanceMeters - right.distanceMeters)
    .slice(0, input.limit);
}

function appendDemoRides(input: {
  persistedItems: RideItem[];
  origin?: string;
  destination?: string;
  limit: number;
}): RideItem[] {
  const seenIds = new Set(input.persistedItems.map((ride) => ride.id));
  const demoItems = demoRides
    .filter(
      (ride) =>
        hasAvailableRideSeats(ride) &&
        matchesRideCityFilter(ride.originCity, input.origin) &&
        matchesRideCityFilter(ride.destinationCity, input.destination) &&
        !seenIds.has(ride.id),
    )
    .map((ride) => ({
      ...ride,
      vehicle: ride.vehicle ?? resolveDemoRideVehicle(ride.driverId),
      duration: getDemoRideDuration(ride),
      routeCoordinates:
        getCachedRouteCoordinates(ride.originCity, ride.destinationCity) ?? ride.routeCoordinates,
    }));

  return [...input.persistedItems, ...demoItems].slice(0, input.limit);
}

export const ridesRoutes = new Elysia({ prefix: '/rides' })
  .get(
    '/',
    async ({ query }) => {
      const filtered = demoRides.filter(
        (ride) =>
          hasAvailableRideSeats(ride) &&
          matchesRideCityFilter(ride.originCity, query.origin) &&
          matchesRideCityFilter(ride.destinationCity, query.destination),
      );

      let items: RideItem[];
      try {
        const persistedItems = await listPersistedRides({
          origin: query.origin,
          destination: query.destination,
        });
        items = appendDemoRides({
          persistedItems,
          origin: query.origin,
          destination: query.destination,
          limit: 50,
        });
      } catch {
        items = filtered.map((ride) => ({
          ...ride,
          vehicle: ride.vehicle ?? resolveDemoRideVehicle(ride.driverId),
          duration: getDemoRideDuration(ride),
          routeCoordinates:
            getCachedRouteCoordinates(ride.originCity, ride.destinationCity) ??
            ride.routeCoordinates,
        }));
      }
      warmRouteCoordinatesForRides(items);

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
      let ride: RideItem | undefined | null;

      try {
        ride = await getPersistedRide(params.id);
      } catch {
        ride = null;
      }

      ride = ride ?? demoRideDetails.get(params.id) ?? demoRides.find((r) => r.id === params.id);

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
            smokingAllowed: boolean;
            childrenAllowed: boolean;
            petsAllowed: boolean;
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
            r.smoking_allowed AS "smokingAllowed",
            r.children_allowed AS "childrenAllowed",
            r.pets_allowed AS "petsAllowed",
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
            AND r.available_seats > 0
          ORDER BY "distanceMeters" ASC
          LIMIT ${maxResults}
        `;

        const persistedItems = rides.map((ride) => ({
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
          tripPreferences: {
            smoking: ride.smokingAllowed,
            children: ride.childrenAllowed,
            pets: ride.petsAllowed,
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
        }));
        const seenIds = new Set(persistedItems.map((ride) => ride.id));
        const demoItems = buildDemoFallbackPayload().items.filter((ride) => !seenIds.has(ride.id));
        const items = [...persistedItems, ...demoItems]
          .sort((left, right) => left.distanceMeters - right.distanceMeters)
          .slice(0, maxResults);

        captureApiEvent({
          ...analyticsContext,
          event: 'rides searched',
          properties: {
            radiusMeters,
            resultCount: items.length,
            hasLimit: !Number.isNaN(limit) && limit > 0,
          },
        });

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

      const canDrive = await computeCanDrive(actorUser.id);

      if (!canDrive.canDrive) {
        return status(403, {
          message:
            canDrive.requiredAction ??
            'You must complete identity verification before publishing a trip.',
          code: canDrive.reasonCode,
        });
      }

      const payload = ridePublishSchema.parse(body) as RidePublishInput;
      const driverDisplay = resolveDriverDisplay(actorUser);
      const geometry = createDemoRideMapGeometry(payload.originCity, payload.destinationCity);
      const departureAt = new Date(payload.departureAt);
      const fallbackRouteMetrics = calculateApproxRouteMetrics(
        geometry.originCoords,
        geometry.destinationCoords,
      );
      const routeMetrics = await getTrafficAwareRouteMetrics({
        origin: geometry.originCoords,
        destination: geometry.destinationCoords,
        departureAt,
      }).catch(() => fallbackRouteMetrics);

      const { insertedRide, insertedTrip } = await db.transaction(async (tx) => {
        const [rideRow] = await tx
          .insert(rides)
          .values({
            driverUserId: actorUser.id,
            originCity: payload.originCity,
            destinationCity: payload.destinationCity,
            originGeom: geometry.originCoords,
            destinationGeom: geometry.destinationCoords,
            departureAt,
            availableSeats: payload.availableSeats,
            luggageSmallCount: payload.luggageCapacity.small,
            luggageMediumCount: payload.luggageCapacity.medium,
            luggageLargeCount: payload.luggageCapacity.large,
            smokingAllowed: payload.tripPreferences.smoking,
            childrenAllowed: payload.tripPreferences.children,
            petsAllowed: payload.tripPreferences.pets,
            seatPriceArsCents: payload.seatPriceArsCents,
          })
          .returning({ id: rides.id });

        const [tripRow] = await tx
          .insert(trips)
          .values({
            driverUserId: actorUser.id,
            status: 'published',
            pickupPointName: payload.originCity,
            pickupPointLatitude: geometry.originCoords.latitude,
            pickupPointLongitude: geometry.originCoords.longitude,
            pickupPointGeom: geometry.originCoords,
            dropoffPointName: payload.destinationCity,
            dropoffPointLatitude: geometry.destinationCoords.latitude,
            dropoffPointLongitude: geometry.destinationCoords.longitude,
            dropoffPointGeom: geometry.destinationCoords,
            routeGeom: createRouteLineStringWkt(geometry.routeCoordinates),
            routePolyline: 'demo',
            routeDistanceMeters: routeMetrics.distanceMeters,
            routeDurationSeconds: routeMetrics.durationSeconds,
            departureAt,
            availableSeats: payload.availableSeats,
            smokingAllowed: payload.tripPreferences.smoking,
            childrenAllowed: payload.tripPreferences.children,
            petsAllowed: payload.tripPreferences.pets,
            seatPriceArsCents: payload.seatPriceArsCents,
          })
          .returning({ id: trips.id });

        if (!rideRow || !tripRow) {
          throw new Error('Could not persist ride');
        }

        await tx.insert(tripParticipants).values({
          tripId: tripRow.id,
          userId: actorUser.id,
          role: 'driver',
          status: 'confirmed',
          seatsReserved: 1,
          confirmedAt: new Date(),
        });

        await tx
          .insert(driverPreferences)
          .values({
            userId: actorUser.id,
            defaultLuggageSmallCount: payload.luggageCapacity.small,
            defaultLuggageMediumCount: payload.luggageCapacity.medium,
            defaultLuggageLargeCount: payload.luggageCapacity.large,
            defaultSmokingAllowed: payload.tripPreferences.smoking,
            defaultChildrenAllowed: payload.tripPreferences.children,
            defaultPetsAllowed: payload.tripPreferences.pets,
            updatedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: driverPreferences.userId,
            set: {
              defaultLuggageSmallCount: payload.luggageCapacity.small,
              defaultLuggageMediumCount: payload.luggageCapacity.medium,
              defaultLuggageLargeCount: payload.luggageCapacity.large,
              defaultSmokingAllowed: payload.tripPreferences.smoking,
              defaultChildrenAllowed: payload.tripPreferences.children,
              defaultPetsAllowed: payload.tripPreferences.pets,
              updatedAt: new Date(),
            },
          });

        return {
          insertedRide: rideRow,
          insertedTrip: tripRow,
        };
      });

      const ride = {
        id: insertedRide.id,
        tripId: insertedTrip.id,
        originCity: payload.originCity,
        destinationCity: payload.destinationCity,
        departureAt: departureAt.toISOString(),
        availableSeats: payload.availableSeats,
        luggageCapacity: payload.luggageCapacity,
        tripPreferences: payload.tripPreferences,
        seatPriceArsCents: payload.seatPriceArsCents,
        ...driverDisplay,
        ...geometry,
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
          smokingAllowed: ride.tripPreferences.smoking,
          childrenAllowed: ride.tripPreferences.children,
          petsAllowed: ride.tripPreferences.pets,
          seatPriceArsCents: ride.seatPriceArsCents,
        },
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
        tripPreferences: t.Optional(tripPreferencesType),
      }),
    },
  );
