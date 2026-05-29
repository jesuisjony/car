import { Elysia, t } from 'elysia';
import { z } from 'zod';

import { defaultTripPreferences, submitTripReviewSchema, tripPreferencesSchema } from '@car/shared';

import { db, sql } from '../../lib/db';
import { tripParticipants, trips } from '../../db/schema';
import { auth } from '../auth/better-auth';
import { demoUpcomingTrips, demoHistoryTrips, demoActiveTrip } from '../../fixtures/demo-data';
import {
  searchTripDropoffAddresses,
  TripDropoffAddressServiceError,
} from './dropoff-address.service';
import { routeGeometryFromPolyline } from './route-geometry';
import { calculateDetour, getOsrmRoute, getTrafficAwareRouteMetrics } from './routing.service';
import {
  getTripReviewEligibility,
  submitTripReview,
  TripReviewsServiceError,
} from './reviews.service';
import { computeCanDrive } from '../verification/service';
import {
  getTripOfferDetail,
  listNearbyTripOfferItems,
  listTripOfferItems,
  publishTripOffer,
} from './offers.service';

const createTripSchema = z.object({
  pickupCityId: z.string().uuid().optional(),
  destinationCityId: z.string().uuid().optional(),
  pickupPointName: z.string().trim().min(2).max(160),
  pickupPointLatitude: z.number().finite().min(-90).max(90),
  pickupPointLongitude: z.number().finite().min(-180).max(180),
  dropoffPointName: z.string().trim().min(2).max(160),
  dropoffPointLatitude: z.number().finite().min(-90).max(90),
  dropoffPointLongitude: z.number().finite().min(-180).max(180),
  departureAt: z.coerce.date(),
  availableSeats: z.number().int().min(1).max(8),
  tripPreferences: tripPreferencesSchema.default(defaultTripPreferences),
  seatPriceArsCents: z.number().int().positive(),
});

const searchTripsSchema = z
  .object({
    pickupLatitude: z.number().finite().min(-90).max(90),
    pickupLongitude: z.number().finite().min(-180).max(180),
    dropoffLatitude: z.number().finite().min(-90).max(90),
    dropoffLongitude: z.number().finite().min(-180).max(180),
    seats: z.number().int().min(1).max(8).default(1),
    exactRadiusMeters: z.number().int().min(250).max(10000).default(3000),
    corridorRadiusMeters: z.number().int().min(500).max(15000).default(7000),
    departureWindowStart: z.coerce.date().optional(),
    departureWindowEnd: z.coerce.date().optional(),
    limit: z.number().int().min(1).max(50).default(30),
  })
  .transform((value) => ({
    ...value,
    departureWindowStart: value.departureWindowStart ?? new Date(),
    departureWindowEnd: value.departureWindowEnd ?? new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
  }));

type TripSearchCandidateRow = {
  id: string;
  driverUserId: string;
  status: string;
  pickupCityId: string | null;
  destinationCityId: string | null;
  pickupPointName: string;
  pickupPointLatitude: number;
  pickupPointLongitude: number;
  dropoffPointName: string;
  dropoffPointLatitude: number;
  dropoffPointLongitude: number;
  routePolyline: string;
  routeDistanceMeters: number;
  routeDurationSeconds: number;
  departureAt: string;
  availableSeats: number;
  smokingAllowed: boolean;
  childrenAllowed: boolean;
  petsAllowed: boolean;
  seatPriceArsCents: number;
  pickupPointDistanceMeters: number;
  dropoffPointDistanceMeters: number;
  pickupCorridorDistanceMeters: number;
  dropoffCorridorDistanceMeters: number;
  pickupFraction: number;
  dropoffFraction: number;
  matchType: 'exact' | 'corridor';
  approxExtraDistanceMeters: number;
  approxExtraDurationSeconds: number;
};

type ProfileTripRow = {
  id: string;
  status: string;
  pickupPointName: string;
  dropoffPointName: string;
  routeDurationSeconds: number;
  departureAt: string;
  availableSeats: number;
  seatPriceArsCents: number;
  driverUserId: string;
  driverName: string;
  pendingPassengerReview: boolean;
};

type ProfileTripItem = {
  id: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  price: number;
  currency: 'ARS';
  driverId: string;
  driverName: string;
  driverInitials: string;
  seats: number;
  availableSeats: number;
  date: string;
  status: 'upcoming' | 'active' | 'completed' | 'cancelled';
  conditions: string[];
  pendingPassengerReview?: boolean;
};

const PRECISE_RERANK_LIMIT = 10;
const MAX_DETOUR_DISTANCE_METERS = 20_000;
const MAX_DETOUR_DURATION_SECONDS = 25 * 60;
const TRIP_RESPONSE_LOCALE = 'es-AR';

async function resolveSessionUserId(request: Request): Promise<string | null> {
  const session = await auth.api.getSession({ headers: request.headers });
  return session?.user.id ?? null;
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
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

function formatTripDate(date: Date): string {
  return new Intl.DateTimeFormat(TRIP_RESPONSE_LOCALE, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'America/Argentina/Buenos_Aires',
  }).format(date);
}

function formatTripTime(date: Date): string {
  return new Intl.DateTimeFormat(TRIP_RESPONSE_LOCALE, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'America/Argentina/Buenos_Aires',
  }).format(date);
}

function resolveProfileTripStatus(row: ProfileTripRow): ProfileTripItem['status'] {
  if (row.status === 'completed') {
    return 'completed';
  }

  if (row.status === 'cancelled') {
    return 'cancelled';
  }

  return 'upcoming';
}

function mapProfileTrip(row: ProfileTripRow): ProfileTripItem {
  const departureAt = new Date(row.departureAt);
  const arrivalAt = new Date(departureAt.getTime() + row.routeDurationSeconds * 1000);

  return {
    id: row.id,
    origin: row.pickupPointName,
    destination: row.dropoffPointName,
    departureTime: formatTripTime(departureAt),
    arrivalTime: formatTripTime(arrivalAt),
    duration: formatDuration(row.routeDurationSeconds),
    price: Math.round(row.seatPriceArsCents / 100),
    currency: 'ARS',
    driverId: row.driverUserId,
    driverName: row.driverName,
    driverInitials: getInitials(row.driverName),
    seats: row.availableSeats,
    availableSeats: row.availableSeats,
    date: formatTripDate(departureAt),
    status: resolveProfileTripStatus(row),
    conditions: [],
    pendingPassengerReview: row.pendingPassengerReview,
  };
}

function isMissingTripsSchemaError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const errorWithCode = error as Error & { code?: string };
  return (
    errorWithCode.code === '42P01' ||
    error.message.includes('relation "trips" does not exist') ||
    error.message.includes('relation "trip_participants" does not exist')
  );
}

function listDemoProfileTrips(timeframe: 'upcoming' | 'history'): ProfileTripItem[] {
  return (timeframe === 'upcoming' ? demoUpcomingTrips : demoHistoryTrips).map((trip) => ({
    ...trip,
    currency: 'ARS' as const,
    status: trip.status as ProfileTripItem['status'],
    pendingPassengerReview: resolveDemoPendingPassengerReview(trip),
  }));
}

async function listProfileTrips(
  userId: string,
  timeframe: 'upcoming' | 'history',
): Promise<ProfileTripItem[]> {
  const statusFilter =
    timeframe === 'upcoming'
      ? sql`AND t.status IN ('published', 'full') AND t.departure_at >= now()`
      : sql`AND (t.status IN ('completed', 'cancelled') OR t.departure_at < now())`;
  const orderDirection = timeframe === 'upcoming' ? sql`ASC` : sql`DESC`;

  let rows: ProfileTripRow[];

  try {
    rows = await sql<ProfileTripRow[]>`
      SELECT
        t.id::text AS id,
        t.status::text AS status,
        t.pickup_point_name AS "pickupPointName",
        t.dropoff_point_name AS "dropoffPointName",
        t.route_duration_seconds AS "routeDurationSeconds",
        t.departure_at::text AS "departureAt",
        t.available_seats AS "availableSeats",
        t.seat_price_ars_cents AS "seatPriceArsCents",
        t.driver_user_id::text AS "driverUserId",
        driver.full_name AS "driverName",
        (
          EXISTS (
            SELECT 1
            FROM trip_participants passenger_participant
            WHERE passenger_participant.trip_id = t.id
              AND passenger_participant.user_id = ${userId}::uuid
              AND passenger_participant.role = 'passenger'
              AND passenger_participant.status = 'completed'
          )
          AND NOT EXISTS (
            SELECT 1
            FROM trip_reviews review
            WHERE review.trip_id = t.id
              AND review.author_user_id = ${userId}::uuid
              AND review.subject_user_id = t.driver_user_id
          )
        ) AS "pendingPassengerReview"
      FROM trips t
      INNER JOIN users driver ON driver.id = t.driver_user_id
      LEFT JOIN trip_participants participant
        ON participant.trip_id = t.id
        AND participant.user_id = ${userId}::uuid
        AND participant.status IN ('confirmed', 'completed')
      WHERE (
        t.driver_user_id = ${userId}::uuid
        OR participant.id IS NOT NULL
      )
      ${statusFilter}
      ORDER BY t.departure_at ${orderDirection}
      LIMIT 20
    `;
  } catch (error) {
    if (isMissingTripsSchemaError(error)) {
      return listDemoProfileTrips(timeframe);
    }
    throw error;
  }

  return rows.map(mapProfileTrip);
}

const allTrips = [...demoUpcomingTrips, ...demoHistoryTrips, demoActiveTrip];

type DemoProfileTrip = (typeof demoUpcomingTrips | typeof demoHistoryTrips)[number];

function resolveDemoPendingPassengerReview(trip: DemoProfileTrip): boolean {
  if ('pendingPassengerReview' in trip && typeof trip.pendingPassengerReview === 'boolean') {
    return trip.pendingPassengerReview;
  }

  return trip.status === 'completed';
}

export const tripsRoutes = new Elysia({ prefix: '/trips' })
  .get(
    '/',
    async ({ query }) => {
      return listTripOfferItems({
        origin: query.origin,
        destination: query.destination,
      });
    },
    {
      query: t.Object({
        origin: t.Optional(t.String()),
        destination: t.Optional(t.String()),
      }),
    },
  )
  .get(
    '/nearby',
    async ({ query, request, status }) => {
      const latitude = Number(query.latitude);
      const longitude = Number(query.longitude);
      const radiusMeters = Number(query.radiusMeters);
      const limit = query.limit == null ? undefined : Number(query.limit);

      if (
        Number.isNaN(latitude) ||
        Number.isNaN(longitude) ||
        Number.isNaN(radiusMeters) ||
        radiusMeters <= 0 ||
        (limit != null && Number.isNaN(limit))
      ) {
        return status(400, {
          message: 'Invalid geospatial query params',
        });
      }

      return listNearbyTripOfferItems({
        latitude,
        longitude,
        radiusMeters,
        limit,
        request,
        analyticsRoute: '/trips/nearby',
      });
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
  .get(
    '/dropoff-address/search',
    async ({ query, request, status }) => {
      const userId = await resolveSessionUserId(request);

      if (!userId) {
        return status(401, { message: 'Unauthorized' });
      }

      try {
        const items = await searchTripDropoffAddresses({
          destinationCityId: query.destinationCityId,
          city: query.city,
          query: query.q,
          limit: query.limit ? Number(query.limit) : undefined,
        });

        return {
          items,
          total: items.length,
        };
      } catch (error) {
        if (error instanceof TripDropoffAddressServiceError) {
          return status(error.statusCode, {
            code: error.code,
            message: error.message,
          });
        }

        return status(502, {
          message: error instanceof Error ? error.message : 'Could not search dropoff addresses',
        });
      }
    },
    {
      query: t.Object({
        destinationCityId: t.Optional(t.String({ format: 'uuid' })),
        city: t.Optional(t.String({ minLength: 2, maxLength: 120 })),
        q: t.String({ minLength: 3, maxLength: 120 }),
        limit: t.Optional(t.String()),
      }),
    },
  )
  .post('/offers', async ({ body, request, status }) => {
    const result = await publishTripOffer({ body, request });

    if (result.statusCode) {
      return status(result.statusCode, result.payload);
    }

    return result.payload;
  })
  .post('/', async ({ body, request, status }) => {
    const userId = await resolveSessionUserId(request);

    if (!userId) {
      return status(401, { message: 'Unauthorized' });
    }

    const parsedBody = createTripSchema.safeParse(body);

    if (!parsedBody.success) {
      return status(400, {
        message: 'Invalid trip payload',
        issues: parsedBody.error.flatten(),
      });
    }

    const canDrive = await computeCanDrive(userId);

    if (!canDrive.canDrive) {
      return status(403, {
        message: canDrive.requiredAction ?? 'Driver verification is required to publish a trip',
        code: canDrive.reasonCode,
      });
    }

    const payload = parsedBody.data;

    try {
      const routedTrip = await getOsrmRoute([
        {
          latitude: payload.pickupPointLatitude,
          longitude: payload.pickupPointLongitude,
        },
        {
          latitude: payload.dropoffPointLatitude,
          longitude: payload.dropoffPointLongitude,
        },
      ]);
      const trafficAwareMetrics = await getTrafficAwareRouteMetrics({
        origin: {
          latitude: payload.pickupPointLatitude,
          longitude: payload.pickupPointLongitude,
        },
        destination: {
          latitude: payload.dropoffPointLatitude,
          longitude: payload.dropoffPointLongitude,
        },
        departureAt: payload.departureAt,
      }).catch(() => routedTrip);

      const routeGeom = routeGeometryFromPolyline(routedTrip.polyline);
      const trip = await db.transaction(async (tx) => {
        const [tripRow] = await tx
          .insert(trips)
          .values({
            driverUserId: userId,
            pickupCityId: payload.pickupCityId,
            destinationCityId: payload.destinationCityId,
            pickupPointName: payload.pickupPointName,
            pickupPointLatitude: payload.pickupPointLatitude,
            pickupPointLongitude: payload.pickupPointLongitude,
            pickupPointGeom: {
              latitude: payload.pickupPointLatitude,
              longitude: payload.pickupPointLongitude,
            },
            dropoffPointName: payload.dropoffPointName,
            dropoffPointLatitude: payload.dropoffPointLatitude,
            dropoffPointLongitude: payload.dropoffPointLongitude,
            dropoffPointGeom: {
              latitude: payload.dropoffPointLatitude,
              longitude: payload.dropoffPointLongitude,
            },
            routeGeom,
            routePolyline: routedTrip.polyline,
            routeDistanceMeters: trafficAwareMetrics.distanceMeters,
            routeDurationSeconds: trafficAwareMetrics.durationSeconds,
            departureAt: payload.departureAt,
            availableSeats: payload.availableSeats,
            smokingAllowed: payload.tripPreferences.smoking,
            childrenAllowed: payload.tripPreferences.children,
            petsAllowed: payload.tripPreferences.pets,
            seatPriceArsCents: payload.seatPriceArsCents,
          })
          .returning({
            id: trips.id,
            status: trips.status,
            driverUserId: trips.driverUserId,
            pickupCityId: trips.pickupCityId,
            destinationCityId: trips.destinationCityId,
            pickupPointName: trips.pickupPointName,
            pickupPointLatitude: trips.pickupPointLatitude,
            pickupPointLongitude: trips.pickupPointLongitude,
            dropoffPointName: trips.dropoffPointName,
            dropoffPointLatitude: trips.dropoffPointLatitude,
            dropoffPointLongitude: trips.dropoffPointLongitude,
            routePolyline: trips.routePolyline,
            routeDistanceMeters: trips.routeDistanceMeters,
            routeDurationSeconds: trips.routeDurationSeconds,
            departureAt: trips.departureAt,
            availableSeats: trips.availableSeats,
            smokingAllowed: trips.smokingAllowed,
            childrenAllowed: trips.childrenAllowed,
            petsAllowed: trips.petsAllowed,
            seatPriceArsCents: trips.seatPriceArsCents,
            createdAt: trips.createdAt,
          });

        if (!tripRow) {
          throw new Error('Could not persist trip');
        }

        await tx.insert(tripParticipants).values({
          tripId: tripRow.id,
          userId,
          role: 'driver',
          status: 'confirmed',
          seatsReserved: 1,
          confirmedAt: new Date(),
        });

        return tripRow;
      });

      return { trip };
    } catch (error) {
      return status(502, {
        message: error instanceof Error ? error.message : 'Could not create trip route',
      });
    }
  })
  .post(
    '/search',
    async ({ body, status }) => {
      const parsedBody = searchTripsSchema.safeParse(body);

      if (!parsedBody.success) {
        return status(400, {
          message: 'Invalid trip search payload',
          issues: parsedBody.error.flatten(),
        });
      }

      const payload = parsedBody.data;

      let candidates: TripSearchCandidateRow[];

      try {
        candidates = await sql<TripSearchCandidateRow[]>`
          WITH input AS (
            SELECT
              ST_SetSRID(ST_MakePoint(${payload.pickupLongitude}, ${payload.pickupLatitude}), 4326)::geography AS pickup_geog,
              ST_SetSRID(ST_MakePoint(${payload.dropoffLongitude}, ${payload.dropoffLatitude}), 4326)::geography AS dropoff_geog,
              ST_SetSRID(ST_MakePoint(${payload.pickupLongitude}, ${payload.pickupLatitude}), 4326) AS pickup_geom,
              ST_SetSRID(ST_MakePoint(${payload.dropoffLongitude}, ${payload.dropoffLatitude}), 4326) AS dropoff_geom
          )
          SELECT
            t.id::text AS id,
            t.driver_user_id::text AS "driverUserId",
            t.status::text AS status,
            t.pickup_city_id::text AS "pickupCityId",
            t.destination_city_id::text AS "destinationCityId",
            t.pickup_point_name AS "pickupPointName",
            t.pickup_point_latitude AS "pickupPointLatitude",
            t.pickup_point_longitude AS "pickupPointLongitude",
            t.dropoff_point_name AS "dropoffPointName",
            t.dropoff_point_latitude AS "dropoffPointLatitude",
            t.dropoff_point_longitude AS "dropoffPointLongitude",
            t.route_polyline AS "routePolyline",
            t.route_distance_meters AS "routeDistanceMeters",
            t.route_duration_seconds AS "routeDurationSeconds",
            t.departure_at::text AS "departureAt",
            t.available_seats AS "availableSeats",
            t.smoking_allowed AS "smokingAllowed",
            t.children_allowed AS "childrenAllowed",
            t.pets_allowed AS "petsAllowed",
            t.seat_price_ars_cents AS "seatPriceArsCents",
            ST_Distance(t.pickup_point_geom, i.pickup_geog)::int AS "pickupPointDistanceMeters",
            ST_Distance(t.dropoff_point_geom, i.dropoff_geog)::int AS "dropoffPointDistanceMeters",
            ST_Distance(t.route_geom::geography, i.pickup_geog)::int AS "pickupCorridorDistanceMeters",
            ST_Distance(t.route_geom::geography, i.dropoff_geog)::int AS "dropoffCorridorDistanceMeters",
            ST_LineLocatePoint(t.route_geom, ST_ClosestPoint(t.route_geom, i.pickup_geom)) AS "pickupFraction",
            ST_LineLocatePoint(t.route_geom, ST_ClosestPoint(t.route_geom, i.dropoff_geom)) AS "dropoffFraction",
            CASE
              WHEN ST_DWithin(t.pickup_point_geom, i.pickup_geog, ${payload.exactRadiusMeters})
                AND ST_DWithin(t.dropoff_point_geom, i.dropoff_geog, ${payload.exactRadiusMeters})
              THEN 'exact'
              ELSE 'corridor'
            END AS "matchType",
            CASE
              WHEN ST_DWithin(t.pickup_point_geom, i.pickup_geog, ${payload.exactRadiusMeters})
                AND ST_DWithin(t.dropoff_point_geom, i.dropoff_geog, ${payload.exactRadiusMeters})
              THEN 0
              ELSE ((
                ST_Distance(t.route_geom::geography, i.pickup_geog)::int +
                ST_Distance(t.route_geom::geography, i.dropoff_geog)::int
              ) * 2)
            END AS "approxExtraDistanceMeters",
            CASE
              WHEN ST_DWithin(t.pickup_point_geom, i.pickup_geog, ${payload.exactRadiusMeters})
                AND ST_DWithin(t.dropoff_point_geom, i.dropoff_geog, ${payload.exactRadiusMeters})
              THEN 0
              ELSE ROUND((
                (
                  ST_Distance(t.route_geom::geography, i.pickup_geog)::int +
                  ST_Distance(t.route_geom::geography, i.dropoff_geog)::int
                ) * 2
              ) / 11.11)
            END AS "approxExtraDurationSeconds"
          FROM trips t
          CROSS JOIN input i
          WHERE t.status = 'published'
            AND t.available_seats >= ${payload.seats}
            AND t.departure_at BETWEEN ${payload.departureWindowStart} AND ${payload.departureWindowEnd}
            AND (
              (
                ST_DWithin(t.pickup_point_geom, i.pickup_geog, ${payload.exactRadiusMeters})
                AND ST_DWithin(t.dropoff_point_geom, i.dropoff_geog, ${payload.exactRadiusMeters})
              )
              OR (
                ST_DWithin(t.route_geom::geography, i.pickup_geog, ${payload.corridorRadiusMeters})
                AND ST_DWithin(t.route_geom::geography, i.dropoff_geog, ${payload.corridorRadiusMeters})
              )
            )
          ORDER BY
            CASE
              WHEN ST_DWithin(t.pickup_point_geom, i.pickup_geog, ${payload.exactRadiusMeters})
                AND ST_DWithin(t.dropoff_point_geom, i.dropoff_geog, ${payload.exactRadiusMeters})
              THEN 0
              ELSE 1
            END ASC,
            "approxExtraDistanceMeters" ASC,
            t.departure_at ASC
          LIMIT ${payload.limit}
        `;
      } catch (error) {
        if (isMissingTripsSchemaError(error)) {
          return { items: [], total: 0 };
        }
        throw error;
      }

      const exactMatches = candidates
        .filter((candidate) => candidate.matchType === 'exact')
        .map((candidate) => ({
          id: candidate.id,
          driverUserId: candidate.driverUserId,
          matchType: candidate.matchType,
          departureAt: candidate.departureAt,
          availableSeats: candidate.availableSeats,
          tripPreferences: {
            smoking: candidate.smokingAllowed,
            children: candidate.childrenAllowed,
            pets: candidate.petsAllowed,
          },
          seatPriceArsCents: candidate.seatPriceArsCents,
          pickupPoint: {
            name: candidate.pickupPointName,
            latitude: candidate.pickupPointLatitude,
            longitude: candidate.pickupPointLongitude,
            distanceMeters: candidate.pickupPointDistanceMeters,
          },
          dropoffPoint: {
            name: candidate.dropoffPointName,
            latitude: candidate.dropoffPointLatitude,
            longitude: candidate.dropoffPointLongitude,
            distanceMeters: candidate.dropoffPointDistanceMeters,
          },
          route: {
            polyline: candidate.routePolyline,
            distanceMeters: candidate.routeDistanceMeters,
            durationSeconds: candidate.routeDurationSeconds,
          },
          detour: {
            distanceMeters: 0,
            durationSeconds: 0,
            isPrecise: true,
          },
        }));

      const corridorCandidates = candidates
        .filter(
          (candidate) =>
            candidate.matchType === 'corridor' &&
            candidate.pickupFraction < candidate.dropoffFraction &&
            candidate.approxExtraDistanceMeters <= MAX_DETOUR_DISTANCE_METERS,
        )
        .slice(0, PRECISE_RERANK_LIMIT);

      const corridorMatches = (
        await Promise.all(
          corridorCandidates.map(async (candidate) => {
            try {
              const detour = await calculateDetour({
                baseDistanceMeters: candidate.routeDistanceMeters,
                baseDurationSeconds: candidate.routeDurationSeconds,
                origin: {
                  latitude: candidate.pickupPointLatitude,
                  longitude: candidate.pickupPointLongitude,
                },
                pickup: {
                  latitude: payload.pickupLatitude,
                  longitude: payload.pickupLongitude,
                },
                dropoff: {
                  latitude: payload.dropoffLatitude,
                  longitude: payload.dropoffLongitude,
                },
                destination: {
                  latitude: candidate.dropoffPointLatitude,
                  longitude: candidate.dropoffPointLongitude,
                },
              });

              const detourDistanceMeters = Math.max(0, detour.distanceMeters);
              const detourDurationSeconds = Math.max(0, detour.durationSeconds);

              if (
                detourDistanceMeters > MAX_DETOUR_DISTANCE_METERS ||
                detourDurationSeconds > MAX_DETOUR_DURATION_SECONDS
              ) {
                return null;
              }

              return {
                id: candidate.id,
                driverUserId: candidate.driverUserId,
                matchType: candidate.matchType,
                departureAt: candidate.departureAt,
                availableSeats: candidate.availableSeats,
                tripPreferences: {
                  smoking: candidate.smokingAllowed,
                  children: candidate.childrenAllowed,
                  pets: candidate.petsAllowed,
                },
                seatPriceArsCents: candidate.seatPriceArsCents,
                pickupPoint: {
                  name: candidate.pickupPointName,
                  latitude: candidate.pickupPointLatitude,
                  longitude: candidate.pickupPointLongitude,
                  distanceMeters: candidate.pickupCorridorDistanceMeters,
                },
                dropoffPoint: {
                  name: candidate.dropoffPointName,
                  latitude: candidate.dropoffPointLatitude,
                  longitude: candidate.dropoffPointLongitude,
                  distanceMeters: candidate.dropoffCorridorDistanceMeters,
                },
                route: {
                  polyline: candidate.routePolyline,
                  distanceMeters: candidate.routeDistanceMeters,
                  durationSeconds: candidate.routeDurationSeconds,
                },
                detour: {
                  distanceMeters: detourDistanceMeters,
                  durationSeconds: detourDurationSeconds,
                  isPrecise: true,
                },
              };
            } catch {
              return null;
            }
          }),
        )
      )
        .filter((candidate): candidate is NonNullable<typeof candidate> => candidate !== null)
        .sort((left, right) => {
          if (left.detour.distanceMeters !== right.detour.distanceMeters) {
            return left.detour.distanceMeters - right.detour.distanceMeters;
          }

          if (left.detour.durationSeconds !== right.detour.durationSeconds) {
            return left.detour.durationSeconds - right.detour.durationSeconds;
          }

          return left.departureAt.localeCompare(right.departureAt);
        });

      return {
        items: [...exactMatches, ...corridorMatches],
        total: exactMatches.length + corridorMatches.length,
      };
    },
    {
      body: t.Object({
        pickupLatitude: t.Number(),
        pickupLongitude: t.Number(),
        dropoffLatitude: t.Number(),
        dropoffLongitude: t.Number(),
        seats: t.Optional(t.Number({ minimum: 1, maximum: 8 })),
        exactRadiusMeters: t.Optional(t.Number({ minimum: 250, maximum: 10000 })),
        corridorRadiusMeters: t.Optional(t.Number({ minimum: 500, maximum: 15000 })),
        departureWindowStart: t.Optional(t.String()),
        departureWindowEnd: t.Optional(t.String()),
        limit: t.Optional(t.Number({ minimum: 1, maximum: 50 })),
      }),
    },
  )
  .get('/upcoming', async ({ request, status }) => {
    const userId = await resolveSessionUserId(request);

    if (!userId) {
      return status(401, { message: 'Unauthorized' });
    }

    const items = await listProfileTrips(userId, 'upcoming');

    return { items, total: items.length };
  })
  .get('/history', async ({ request, status }) => {
    const userId = await resolveSessionUserId(request);

    if (!userId) {
      return status(401, { message: 'Unauthorized' });
    }

    const items = await listProfileTrips(userId, 'history');

    return { items, total: items.length };
  })
  .get('/active', async ({ request, status }) => {
    const userId = await resolveSessionUserId(request);

    if (!userId) {
      return status(401, { message: 'Unauthorized' });
    }

    const [trip] = await listProfileTrips(userId, 'upcoming');

    if (!trip) {
      return status(404, { message: 'Active trip not found' });
    }

    return { trip: { ...trip, status: 'active' as const } };
  })
  .get(
    '/:id/reviews/eligibility',
    async ({ params, request, status }) => {
      const actorUserId = await resolveSessionUserId(request);

      if (!actorUserId) {
        return status(401, { message: 'Unauthorized' });
      }

      try {
        const eligibility = await getTripReviewEligibility(params.id, actorUserId);
        return eligibility;
      } catch (error) {
        if (error instanceof TripReviewsServiceError) {
          return status(error.statusCode, {
            code: error.code,
            message: error.message,
          });
        }

        return status(500, {
          message: error instanceof Error ? error.message : 'Could not resolve review eligibility',
        });
      }
    },
    {
      params: t.Object({
        id: t.String({ format: 'uuid' }),
      }),
    },
  )
  .post(
    '/:id/reviews',
    async ({ params, body, request, status }) => {
      const actorUserId = await resolveSessionUserId(request);

      if (!actorUserId) {
        return status(401, { message: 'Unauthorized' });
      }

      const parsedBody = submitTripReviewSchema.safeParse(body);

      if (!parsedBody.success) {
        return status(400, {
          message: 'Invalid trip review payload',
          issues: parsedBody.error.flatten(),
        });
      }

      try {
        const review = await submitTripReview(params.id, actorUserId, parsedBody.data);
        return { review };
      } catch (error) {
        if (error instanceof TripReviewsServiceError) {
          return status(error.statusCode, {
            code: error.code,
            message: error.message,
          });
        }

        return status(500, {
          message: error instanceof Error ? error.message : 'Could not submit trip review',
        });
      }
    },
    {
      params: t.Object({
        id: t.String({ format: 'uuid' }),
      }),
      body: t.Object({
        subjectUserId: t.String({ format: 'uuid' }),
        score: t.Number({ minimum: 1, maximum: 5 }),
        comment: t.Optional(t.String({ minLength: 3, maxLength: 1000 })),
      }),
    },
  )
  .get(
    '/:id',
    async ({ params, request, status }) => {
      const userId = await resolveSessionUserId(request);

      if (userId) {
        try {
          const persistedTrips = await sql<ProfileTripRow[]>`
            SELECT
              t.id::text AS id,
              t.status::text AS status,
              t.pickup_point_name AS "pickupPointName",
              t.dropoff_point_name AS "dropoffPointName",
              t.route_duration_seconds AS "routeDurationSeconds",
              t.departure_at::text AS "departureAt",
              t.available_seats AS "availableSeats",
              t.seat_price_ars_cents AS "seatPriceArsCents",
              t.driver_user_id::text AS "driverUserId",
              driver.full_name AS "driverName",
              (
                EXISTS (
                  SELECT 1
                  FROM trip_participants passenger_participant
                  WHERE passenger_participant.trip_id = t.id
                    AND passenger_participant.user_id = ${userId}::uuid
                    AND passenger_participant.role = 'passenger'
                    AND passenger_participant.status = 'completed'
                )
                AND NOT EXISTS (
                  SELECT 1
                  FROM trip_reviews review
                  WHERE review.trip_id = t.id
                    AND review.author_user_id = ${userId}::uuid
                    AND review.subject_user_id = t.driver_user_id
                )
              ) AS "pendingPassengerReview"
            FROM trips t
            INNER JOIN users driver ON driver.id = t.driver_user_id
            LEFT JOIN trip_participants participant
              ON participant.trip_id = t.id
              AND participant.user_id = ${userId}::uuid
              AND participant.status IN ('confirmed', 'completed')
            WHERE t.id = ${params.id}::uuid
              AND (
                t.driver_user_id = ${userId}::uuid
                OR participant.id IS NOT NULL
              )
            LIMIT 1
          `;

          const persistedTrip = persistedTrips[0];

          if (persistedTrip) {
            return { trip: mapProfileTrip(persistedTrip) };
          }
        } catch {
          // Fall back to public trip offers and fixtures when id is not a UUID or DB lookup fails.
        }
      }

      const tripOffer = await getTripOfferDetail(params.id);

      if (tripOffer) {
        return { trip: tripOffer };
      }

      const trip = allTrips.find((t) => t.id === params.id);

      if (!trip) {
        return status(404, { message: 'Trip not found' });
      }

      return { trip };
    },
    {
      params: t.Object({
        id: t.String({ minLength: 1 }),
      }),
    },
  );
