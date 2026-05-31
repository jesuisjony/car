import { buildWhatsAppTripLink } from '@car/integrations';
import {
  tripPublishSchema,
  type LatLng,
  type LuggageCapacity,
  type TripPublishInput,
  type TripPreferences,
  type VehicleSummary,
} from '@car/shared';

import { captureApiEvent, captureApiException, getApiAnalyticsContext } from '../../lib/analytics';
import { env } from '../../config/env';
import { db, sql } from '../../lib/db';
import { TripOfferPublishError } from '../../lib/http-error';
import { getSessionUserFromRequest } from '../auth/session';
import { normalizeSearchText } from './search-text';
import { computeCanDrive } from '../verification/service';
import { decodePolyline, encodePolyline, routeGeometryFromPolyline } from './route-geometry';
import { getOsrmRoute, getTrafficAwareRouteMetrics } from './routing.service';
import { driverPreferences, tripParticipants, trips } from '../../db/schema';
import {
  createDemoTripMapGeometry,
  createRouteLineStringWkt,
  demoTrips as demoTripOffers,
  demoTripDetails as demoTripOfferDetails,
  getDemoCityCoords,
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
const OSRM_ROUTE_CACHE_MAX_ENTRIES = 200;
const DEMO_COORDINATION_WHATSAPP_PHONE = '5493410000000';

function shouldIncludeDemoTripOffers(): boolean {
  return env.ENABLE_DEMO_TRIP_OFFERS;
}

function shouldSkipPersistedTripLookup(): boolean {
  return env.NODE_ENV === 'test' && process.env.RUN_DB_TESTS !== '1';
}

function getRouteCacheKey(originCity: string, destinationCity: string): string {
  return `${originCity}::${destinationCity}`;
}

function getCachedRouteCoordinates(
  originCity: string,
  destinationCity: string,
): Array<{ latitude: number; longitude: number }> | null {
  return osrmRouteCache.get(getRouteCacheKey(originCity, destinationCity)) ?? null;
}

function setCachedRouteCoordinates(
  cacheKey: string,
  coordinates: Array<{ latitude: number; longitude: number }>,
): void {
  if (osrmRouteCache.size >= OSRM_ROUTE_CACHE_MAX_ENTRIES && !osrmRouteCache.has(cacheKey)) {
    const oldestKey = osrmRouteCache.keys().next().value;

    if (oldestKey) {
      osrmRouteCache.delete(oldestKey);
    }
  }

  osrmRouteCache.set(cacheKey, coordinates);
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
      setCachedRouteCoordinates(cacheKey, coordinates);
      osrmRouteFailures.delete(cacheKey);
      return coordinates;
    } catch (error) {
      osrmRouteFailures.set(cacheKey, Date.now());
      console.warn(
        `[trips] OSRM route unavailable for ${originCity} -> ${destinationCity}: ${describeRoutingError(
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

function warmRouteCoordinatesForTrips(
  tripItems: Array<{ originCity: string; destinationCity: string }>,
): void {
  const routeKeys = new Set<string>();

  for (const trip of tripItems) {
    const cacheKey = getRouteCacheKey(trip.originCity, trip.destinationCity);

    if (routeKeys.has(cacheKey)) {
      continue;
    }

    routeKeys.add(cacheKey);
    warmRouteCoordinates(trip.originCity, trip.destinationCity);
  }
}

type SessionUser = {
  id: string;
  email?: string | null;
  name?: string | null;
  fullName?: string | null;
};

type TripOfferItem = {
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

type PersistedTripOfferRow = {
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
  routePolyline: string;
};

type PublishRoute = {
  routeCoordinates: LatLng[];
  routeGeom: string;
  routePolyline: string;
  distanceMeters: number;
  durationSeconds: number;
};

type PublishGeometry = {
  originCoords: LatLng;
  destinationCoords: LatLng;
  routeCoordinates: LatLng[];
  source: 'explicit' | 'city';
};

async function resolveSessionUser(request: Request): Promise<SessionUser | null> {
  const user = await getSessionUserFromRequest(request);
  if (!user) {
    return null;
  }

  return user;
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
  const demoUser = shouldIncludeDemoTripOffers() ? resolveDemoUserById(user.id) : undefined;
  const driverName = demoUser?.name ?? user.fullName ?? user.name ?? 'Conductor';

  return {
    driverId: user.id,
    driverName,
    driverInitials: demoUser?.initials ?? getInitials(driverName),
    driverRating: demoUser?.rating,
    vehicle: demoUser?.vehicle,
  };
}

function resolveDemoTripVehicle(driverId: string | undefined): VehicleSummary | undefined {
  return driverId ? resolveDemoUserById(driverId)?.vehicle : undefined;
}

function resolveTripCoordinationPhone(): string {
  if (env.TRIP_COORDINATION_WHATSAPP_PHONE) {
    return env.TRIP_COORDINATION_WHATSAPP_PHONE;
  }

  if (shouldIncludeDemoTripOffers()) {
    return DEMO_COORDINATION_WHATSAPP_PHONE;
  }

  throw new Error('TRIP_COORDINATION_WHATSAPP_PHONE is required to publish trips');
}

function decodeStoredRoutePolyline(
  routePolyline: string,
  originCity: string,
  destinationCity: string,
): LatLng[] {
  try {
    return decodePolyline(routePolyline);
  } catch {
    return createDemoTripMapGeometry(originCity, destinationCity).routeCoordinates;
  }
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

function hasExplicitPublishCoordinates(input: TripPublishInput): boolean {
  const coordinateValues = [
    input.originLatitude,
    input.originLongitude,
    input.destinationLatitude,
    input.destinationLongitude,
  ];
  const providedCount = coordinateValues.filter((value) => value != null).length;

  if (providedCount > 0 && providedCount < coordinateValues.length) {
    throw new TripOfferPublishError('Origin and destination coordinates must be provided together');
  }

  return (
    input.originLatitude != null &&
    input.originLongitude != null &&
    input.destinationLatitude != null &&
    input.destinationLongitude != null
  );
}

async function resolvePersistedCityCoords(cityName: string): Promise<LatLng | null> {
  const normalizedCityName = normalizeSearchText(cityName);
  const rows = await sql<Array<{ latitude: number; longitude: number }>>`
    SELECT latitude, longitude
    FROM cities
    WHERE country_code = 'AR'
      AND (search_name = ${normalizedCityName} OR lower(name) = lower(${cityName}))
    ORDER BY population DESC NULLS LAST
    LIMIT 1
  `;
  const city = rows[0];

  return city ? { latitude: Number(city.latitude), longitude: Number(city.longitude) } : null;
}

async function resolvePublishCityCoords(cityName: string): Promise<LatLng | null> {
  try {
    const persistedCoords = await resolvePersistedCityCoords(cityName);

    if (persistedCoords) {
      return persistedCoords;
    }
  } catch (error) {
    if (!shouldIncludeDemoTripOffers()) {
      throw error;
    }
  }

  return shouldIncludeDemoTripOffers() ? getDemoCityCoords(cityName) : null;
}

async function resolvePublishGeometry(payload: TripPublishInput): Promise<PublishGeometry> {
  if (hasExplicitPublishCoordinates(payload)) {
    const originCoords = {
      latitude: payload.originLatitude as number,
      longitude: payload.originLongitude as number,
    };
    const destinationCoords = {
      latitude: payload.destinationLatitude as number,
      longitude: payload.destinationLongitude as number,
    };

    return {
      originCoords,
      destinationCoords,
      routeCoordinates: [originCoords, destinationCoords],
      source: 'explicit',
    };
  }

  const [originCoords, destinationCoords] = await Promise.all([
    resolvePublishCityCoords(payload.originCity),
    resolvePublishCityCoords(payload.destinationCity),
  ]);

  if (!originCoords || !destinationCoords) {
    throw new TripOfferPublishError(
      'Publish trips with explicit origin and destination coordinates, or use supported city names',
    );
  }

  return {
    originCoords,
    destinationCoords,
    routeCoordinates: [originCoords, destinationCoords],
    source: 'city',
  };
}

async function resolvePublishRoute(input: {
  originCity: string;
  destinationCity: string;
  geometry: PublishGeometry;
  departureAt: Date;
}): Promise<PublishRoute> {
  try {
    const osrmRoute = await getOsrmRoute([
      input.geometry.originCoords,
      input.geometry.destinationCoords,
    ]);
    const routeMetrics = await getTrafficAwareRouteMetrics({
      origin: input.geometry.originCoords,
      destination: input.geometry.destinationCoords,
      departureAt: input.departureAt,
    }).catch(() => osrmRoute);
    const routeCoordinates = decodePolyline(osrmRoute.polyline);

    return {
      routeCoordinates,
      routeGeom: routeGeometryFromPolyline(osrmRoute.polyline),
      routePolyline: osrmRoute.polyline,
      distanceMeters: routeMetrics.distanceMeters,
      durationSeconds: routeMetrics.durationSeconds,
    };
  } catch (error) {
    const fallbackRouteMetrics = calculateApproxRouteMetrics(
      input.geometry.originCoords,
      input.geometry.destinationCoords,
    );
    const routePolyline = encodePolyline(input.geometry.routeCoordinates);

    console.warn(
      `[trips] OSRM route unavailable while publishing ${input.originCity} -> ${
        input.destinationCity
      }: ${describeRoutingError(error)}`,
    );

    return {
      routeCoordinates: input.geometry.routeCoordinates,
      routeGeom: createRouteLineStringWkt(input.geometry.routeCoordinates),
      routePolyline,
      distanceMeters: fallbackRouteMetrics.distanceMeters,
      durationSeconds: fallbackRouteMetrics.durationSeconds,
    };
  }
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

const fallbackDemoTripDurationByDestination: Record<string, string> = {
  'La Plata': '1 h 5 min',
  Pinamar: '4 h 45 min',
  Pilar: '50 min',
  'Mar del Plata': '5 h',
  'Mar de Ajo': '4 h 30 min',
  Rosario: '4 h',
  'Santa Fe': '5 h 30 min',
};

function getDemoTripDuration(trip: {
  id: string;
  destinationCity: string;
  duration?: string;
}): string {
  return (
    trip.duration ??
    demoTripOfferDetails.get(trip.id)?.duration ??
    fallbackDemoTripDurationByDestination[trip.destinationCity] ??
    '1 h'
  );
}

function mapPersistedTripOfferRow(row: PersistedTripOfferRow): TripOfferItem {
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
    duration: formatDuration(routeDurationSeconds),
    routeCoordinates: decodeStoredRoutePolyline(
      row.routePolyline,
      row.originCity,
      row.destinationCity,
    ),
  };
}

async function listPersistedTripOffers(input: {
  origin?: string;
  destination?: string;
  limit?: number;
}): Promise<TripOfferItem[]> {
  const originFilter = input.origin ? `%${normalizeSearchText(input.origin)}%` : null;
  const destinationFilter = input.destination
    ? `%${normalizeSearchText(input.destination)}%`
    : null;

  const rows = await sql<PersistedTripOfferRow[]>`
    SELECT
      t.id::text AS id,
      t.pickup_point_name AS "originCity",
      t.dropoff_point_name AS "destinationCity",
      t.departure_at::text AS "departureAt",
      t.seat_price_ars_cents AS "seatPriceArsCents",
      COALESCE(dp.default_luggage_small_count, 0) AS "luggageSmallCount",
      COALESCE(dp.default_luggage_medium_count, 0) AS "luggageMediumCount",
      COALESCE(dp.default_luggage_large_count, 0) AS "luggageLargeCount",
      t.smoking_allowed AS "smokingAllowed",
      t.children_allowed AS "childrenAllowed",
      t.pets_allowed AS "petsAllowed",
      t.available_seats AS "availableSeats",
      t.dropoff_point_latitude AS "destinationLatitude",
      t.dropoff_point_longitude AS "destinationLongitude",
      t.pickup_point_latitude AS "originLatitude",
      t.pickup_point_longitude AS "originLongitude",
      u.id::text AS "driverId",
      u.full_name AS "driverName",
      LEFT(u.full_name, 2) AS "driverInitials",
      t.route_duration_seconds AS "routeDurationSeconds",
      t.route_polyline AS "routePolyline"
    FROM trips t
    LEFT JOIN users u ON u.id = t.driver_user_id
    LEFT JOIN driver_preferences dp ON dp.user_id = t.driver_user_id
    WHERE t.deleted_at IS NULL
      AND (${originFilter}::text IS NULL OR lower(t.pickup_point_name) LIKE ${originFilter})
      AND (${destinationFilter}::text IS NULL OR lower(t.dropoff_point_name) LIKE ${destinationFilter})
      AND t.status IN ('published', 'full')
      AND t.available_seats > 0
    ORDER BY t.departure_at ASC
    LIMIT ${input.limit ?? 50}
  `;

  return rows.map(mapPersistedTripOfferRow);
}

async function getPersistedTripOffer(id: string): Promise<TripOfferItem | null> {
  if (!isUuid(id)) {
    return null;
  }

  const rows = await sql<PersistedTripOfferRow[]>`
    SELECT
      t.id::text AS id,
      t.pickup_point_name AS "originCity",
      t.dropoff_point_name AS "destinationCity",
      t.departure_at::text AS "departureAt",
      t.seat_price_ars_cents AS "seatPriceArsCents",
      COALESCE(dp.default_luggage_small_count, 0) AS "luggageSmallCount",
      COALESCE(dp.default_luggage_medium_count, 0) AS "luggageMediumCount",
      COALESCE(dp.default_luggage_large_count, 0) AS "luggageLargeCount",
      t.smoking_allowed AS "smokingAllowed",
      t.children_allowed AS "childrenAllowed",
      t.pets_allowed AS "petsAllowed",
      t.available_seats AS "availableSeats",
      t.dropoff_point_latitude AS "destinationLatitude",
      t.dropoff_point_longitude AS "destinationLongitude",
      t.pickup_point_latitude AS "originLatitude",
      t.pickup_point_longitude AS "originLongitude",
      u.id::text AS "driverId",
      u.full_name AS "driverName",
      LEFT(u.full_name, 2) AS "driverInitials",
      t.route_duration_seconds AS "routeDurationSeconds",
      t.route_polyline AS "routePolyline"
    FROM trips t
    LEFT JOIN users u ON u.id = t.driver_user_id
    LEFT JOIN driver_preferences dp ON dp.user_id = t.driver_user_id
    WHERE t.id = ${id}::uuid
      AND t.deleted_at IS NULL
    LIMIT 1
  `;

  return rows[0] ? mapPersistedTripOfferRow(rows[0]) : null;
}

function matchesTripCityFilter(city: string, query: string | undefined): boolean {
  const normalizedQuery = normalizeSearchText(query ?? '');

  if (!normalizedQuery) {
    return true;
  }

  return normalizeSearchText(city).includes(normalizedQuery);
}

function hasAvailableTripSeats(trip: { availableSeats: number }): boolean {
  return trip.availableSeats > 0;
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

function buildNearbyTripItemsFromDemo(input: {
  latitude: number;
  longitude: number;
  radiusMeters: number;
  limit: number;
}) {
  const searchOrigin = {
    latitude: input.latitude,
    longitude: input.longitude,
  };

  return demoTripOffers
    .filter(hasAvailableTripSeats)
    .map((trip) => {
      const originCoords =
        trip.originCoords ??
        createDemoTripMapGeometry(trip.originCity, trip.destinationCity).originCoords;
      const destinationCoords =
        trip.destinationCoords ??
        createDemoTripMapGeometry(trip.originCity, trip.destinationCity).destinationCoords;
      const distanceMeters = calculateDistanceMeters(searchOrigin, originCoords);

      return {
        id: trip.id,
        originCity: trip.originCity,
        destinationCity: trip.destinationCity,
        departureAt: trip.departureAt,
        seatPriceArsCents: trip.seatPriceArsCents,
        luggageCapacity: trip.luggageCapacity,
        tripPreferences: trip.tripPreferences,
        distanceMeters,
        availableSeats: trip.availableSeats,
        destinationCoords,
        originCoords,
        driverId: trip.driverId,
        driverName: trip.driverName,
        driverInitials: trip.driverInitials?.toUpperCase(),
        vehicle: trip.vehicle ?? resolveDemoTripVehicle(trip.driverId),
        duration: getDemoTripDuration(trip),
      };
    })
    .filter((trip) => trip.distanceMeters <= input.radiusMeters)
    .sort((left, right) => left.distanceMeters - right.distanceMeters)
    .slice(0, input.limit);
}

function appendDemoTrips(input: {
  persistedItems: TripOfferItem[];
  origin?: string;
  destination?: string;
  limit: number;
}): TripOfferItem[] {
  const seenIds = new Set(input.persistedItems.map((trip) => trip.id));
  const demoItems = demoTripOffers
    .filter(
      (trip) =>
        hasAvailableTripSeats(trip) &&
        matchesTripCityFilter(trip.originCity, input.origin) &&
        matchesTripCityFilter(trip.destinationCity, input.destination) &&
        !seenIds.has(trip.id),
    )
    .map((trip) => ({
      ...trip,
      vehicle: trip.vehicle ?? resolveDemoTripVehicle(trip.driverId),
      duration: getDemoTripDuration(trip),
      routeCoordinates:
        getCachedRouteCoordinates(trip.originCity, trip.destinationCity) ?? trip.routeCoordinates,
    }));

  return [...input.persistedItems, ...demoItems].slice(0, input.limit);
}

export async function listTripOfferItems(query: {
  origin?: string;
  destination?: string;
}): Promise<{ items: TripOfferItem[]; total: number }> {
  let items: TripOfferItem[];
  try {
    const persistedItems = shouldSkipPersistedTripLookup()
      ? []
      : await listPersistedTripOffers({
          origin: query.origin,
          destination: query.destination,
        });
    items = shouldIncludeDemoTripOffers()
      ? appendDemoTrips({
          persistedItems,
          origin: query.origin,
          destination: query.destination,
          limit: 50,
        })
      : persistedItems;
  } catch (error) {
    if (!shouldIncludeDemoTripOffers()) {
      throw error;
    }

    items = demoTripOffers
      .filter(
        (trip) =>
          hasAvailableTripSeats(trip) &&
          matchesTripCityFilter(trip.originCity, query.origin) &&
          matchesTripCityFilter(trip.destinationCity, query.destination),
      )
      .map((trip) => ({
        ...trip,
        vehicle: trip.vehicle ?? resolveDemoTripVehicle(trip.driverId),
        duration: getDemoTripDuration(trip),
        routeCoordinates:
          getCachedRouteCoordinates(trip.originCity, trip.destinationCity) ?? trip.routeCoordinates,
      }));
  }
  warmRouteCoordinatesForTrips(items);

  return {
    items,
    total: items.length,
  };
}

export async function getTripOfferDetail(tripId: string): Promise<TripOfferItem | null> {
  let trip: TripOfferItem | undefined | null;

  try {
    trip = shouldSkipPersistedTripLookup() ? null : await getPersistedTripOffer(tripId);
  } catch {
    trip = null;
  }

  trip =
    trip ??
    (shouldIncludeDemoTripOffers()
      ? (demoTripOfferDetails.get(tripId) ?? demoTripOffers.find((item) => item.id === tripId))
      : null);

  if (!trip) {
    return null;
  }

  const routeCoordinates = getCachedRouteCoordinates(trip.originCity, trip.destinationCity);
  warmRouteCoordinates(trip.originCity, trip.destinationCity);

  return {
    ...trip,
    vehicle:
      trip.vehicle ??
      (shouldIncludeDemoTripOffers() ? resolveDemoTripVehicle(trip.driverId) : undefined),
    routeCoordinates: routeCoordinates ?? trip.routeCoordinates,
  };
}

export async function listNearbyTripOfferItems(input: {
  latitude: number;
  longitude: number;
  radiusMeters: number;
  limit?: number;
  request: Request;
  analyticsRoute: string;
}) {
  const maxResults = input.limit == null || input.limit <= 0 ? 25 : Math.min(input.limit, 100);
  const analyticsContext = getApiAnalyticsContext(input.request, 'trips-nearby-anonymous');
  const buildDemoFallbackPayload = () => {
    const items = buildNearbyTripItemsFromDemo({
      latitude: input.latitude,
      longitude: input.longitude,
      radiusMeters: input.radiusMeters,
      limit: maxResults,
    });

    return {
      items,
      total: items.length,
    };
  };

  try {
    if (shouldSkipPersistedTripLookup()) {
      return buildDemoFallbackPayload();
    }

    const tripRows = await sql<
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
        t.id::text AS id,
        t.pickup_point_name AS "originCity",
        t.dropoff_point_name AS "destinationCity",
        t.departure_at::text AS "departureAt",
        t.seat_price_ars_cents AS "seatPriceArsCents",
        COALESCE(dp.default_luggage_small_count, 0) AS "luggageSmallCount",
        COALESCE(dp.default_luggage_medium_count, 0) AS "luggageMediumCount",
        COALESCE(dp.default_luggage_large_count, 0) AS "luggageLargeCount",
        t.smoking_allowed AS "smokingAllowed",
        t.children_allowed AS "childrenAllowed",
        t.pets_allowed AS "petsAllowed",
        t.available_seats AS "availableSeats",
        ST_Distance(
          t.pickup_point_geom,
          ST_SetSRID(ST_MakePoint(${input.longitude}, ${input.latitude}), 4326)::geography
        )::int AS "distanceMeters",
        t.dropoff_point_latitude AS "destinationLatitude",
        t.dropoff_point_longitude AS "destinationLongitude",
        t.pickup_point_latitude AS "originLatitude",
        t.pickup_point_longitude AS "originLongitude",
        u.id::text AS "driverId",
        u.full_name AS "driverName",
        LEFT(u.full_name, 2) AS "driverInitials"
      FROM trips t
      LEFT JOIN users u ON u.id = t.driver_user_id
      LEFT JOIN driver_preferences dp ON dp.user_id = t.driver_user_id
      WHERE t.deleted_at IS NULL
        AND ST_DWithin(
        t.pickup_point_geom,
        ST_SetSRID(ST_MakePoint(${input.longitude}, ${input.latitude}), 4326)::geography,
        ${input.radiusMeters}
      )
        AND t.status IN ('published', 'full')
        AND t.available_seats > 0
      ORDER BY "distanceMeters" ASC
      LIMIT ${maxResults}
    `;

    const persistedItems = tripRows.map((trip) => ({
      id: trip.id,
      originCity: trip.originCity,
      destinationCity: trip.destinationCity,
      departureAt: trip.departureAt,
      seatPriceArsCents: trip.seatPriceArsCents,
      luggageCapacity: {
        small: trip.luggageSmallCount,
        medium: trip.luggageMediumCount,
        large: trip.luggageLargeCount,
      },
      tripPreferences: {
        smoking: trip.smokingAllowed,
        children: trip.childrenAllowed,
        pets: trip.petsAllowed,
      },
      distanceMeters: trip.distanceMeters,
      availableSeats: trip.availableSeats,
      destinationCoords: {
        latitude: Number(trip.destinationLatitude),
        longitude: Number(trip.destinationLongitude),
      },
      originCoords: {
        latitude: Number(trip.originLatitude),
        longitude: Number(trip.originLongitude),
      },
      driverId: trip.driverId,
      driverName: trip.driverName,
      driverInitials: trip.driverInitials?.toUpperCase(),
    }));
    const seenIds = new Set(persistedItems.map((trip) => trip.id));
    const demoItems = shouldIncludeDemoTripOffers()
      ? buildDemoFallbackPayload().items.filter((trip) => !seenIds.has(trip.id))
      : [];
    const items = [...persistedItems, ...demoItems]
      .sort((left, right) => left.distanceMeters - right.distanceMeters)
      .slice(0, maxResults);

    captureApiEvent({
      ...analyticsContext,
      event: 'trips searched',
      properties: {
        radiusMeters: input.radiusMeters,
        resultCount: items.length,
        hasLimit: input.limit != null && input.limit > 0,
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
        route: input.analyticsRoute,
      },
      analyticsContext.sessionId,
    );

    if (shouldIncludeDemoTripOffers()) {
      return buildDemoFallbackPayload();
    }

    throw error;
  }
}

export async function publishTripOffer(input: {
  body: unknown;
  request: Request;
}): Promise<{ statusCode?: 400 | 401 | 403; payload: unknown }> {
  const actorUser = await resolveSessionUser(input.request);

  if (!actorUser) {
    return {
      statusCode: 401,
      payload: { message: 'Unauthorized' },
    };
  }

  const canDrive = await computeCanDrive(actorUser.id);

  if (!canDrive.canDrive) {
    return {
      statusCode: 403,
      payload: {
        message:
          canDrive.requiredAction ??
          'You must complete identity verification before publishing a trip.',
        code: canDrive.reasonCode,
      },
    };
  }

  const parsedPayload = tripPublishSchema.safeParse(input.body);

  if (!parsedPayload.success) {
    return {
      statusCode: 400,
      payload: {
        message: 'Invalid trip publish payload',
        code: 'VALIDATION_ERROR',
        issues: parsedPayload.error.flatten(),
      },
    };
  }

  const payload = parsedPayload.data as TripPublishInput;
  const coordinationPhone = resolveTripCoordinationPhone();
  const driverDisplay = resolveDriverDisplay(actorUser);
  const departureAt = new Date(payload.departureAt);
  const geometry = await resolvePublishGeometry(payload);
  const publishRoute = await resolvePublishRoute({
    originCity: payload.originCity,
    destinationCity: payload.destinationCity,
    geometry,
    departureAt,
  });

  const insertedTrip = await db.transaction(async (tx) => {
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
        routeGeom: publishRoute.routeGeom,
        routePolyline: publishRoute.routePolyline,
        routeDistanceMeters: publishRoute.distanceMeters,
        routeDurationSeconds: publishRoute.durationSeconds,
        departureAt,
        availableSeats: payload.availableSeats,
        smokingAllowed: payload.tripPreferences.smoking,
        childrenAllowed: payload.tripPreferences.children,
        petsAllowed: payload.tripPreferences.pets,
        seatPriceArsCents: payload.seatPriceArsCents,
      })
      .returning({ id: trips.id });

    if (!tripRow) {
      throw new Error('Could not persist trip');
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

    return tripRow;
  });

  const trip = {
    id: insertedTrip.id,
    tripId: insertedTrip.id,
    originCity: payload.originCity,
    destinationCity: payload.destinationCity,
    departureAt: departureAt.toISOString(),
    availableSeats: payload.availableSeats,
    luggageCapacity: payload.luggageCapacity,
    tripPreferences: payload.tripPreferences,
    seatPriceArsCents: payload.seatPriceArsCents,
    ...driverDisplay,
    originCoords: geometry.originCoords,
    destinationCoords: geometry.destinationCoords,
    routeCoordinates: publishRoute.routeCoordinates,
  };
  captureApiEvent({
    distinctId: actorUser.id,
    event: 'trip created',
    properties: {
      originCity: trip.originCity,
      destinationCity: trip.destinationCity,
      availableSeats: trip.availableSeats,
      luggageSmallCount: trip.luggageCapacity.small,
      luggageMediumCount: trip.luggageCapacity.medium,
      luggageLargeCount: trip.luggageCapacity.large,
      smokingAllowed: trip.tripPreferences.smoking,
      childrenAllowed: trip.tripPreferences.children,
      petsAllowed: trip.tripPreferences.pets,
      seatPriceArsCents: trip.seatPriceArsCents,
      geometrySource: geometry.source,
    },
  });

  return {
    payload: {
      trip,
      coordinationLink: buildWhatsAppTripLink(coordinationPhone, {
        originCity: trip.originCity,
        destinationCity: trip.destinationCity,
        tripId: trip.id,
      }),
    },
  };
}
