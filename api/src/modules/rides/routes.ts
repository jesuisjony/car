import { Elysia, t } from 'elysia';

import { buildWhatsAppRideLink } from '@car/integrations-ar';
import { ridePublishSchema, type RidePublishInput } from '@car/shared';

import {
  captureApiEvent,
  captureApiException,
  getApiBooleanFeatureFlag,
} from '../../lib/analytics';
import { sql } from '../../lib/db';
import { auth } from '../auth/better-auth';
import { computeCanDrive } from '../verification/service';

type RideItem = {
  id: string;
  originCity: string;
  destinationCity: string;
  departureAt: string;
  seatPriceArsCents: number;
};

const mockRides: RideItem[] = [
  {
    id: 'ride-1',
    originCity: 'Palermo',
    destinationCity: 'Retiro',
    departureAt: new Date().toISOString(),
    seatPriceArsCents: 2500,
  },
  {
    id: 'ride-2',
    originCity: 'Palermo',
    destinationCity: 'Retiro',
    departureAt: new Date(Date.now() + 3600000).toISOString(),
    seatPriceArsCents: 2200,
  },
  {
    id: 'ride-3',
    originCity: 'Palermo',
    destinationCity: 'Retiro',
    departureAt: new Date(Date.now() + 7200000).toISOString(),
    seatPriceArsCents: 2000,
  },
];

async function resolveSessionUserId(request: Request): Promise<string | null> {
  const session = await auth.api.getSession({ headers: request.headers });
  return session?.user.id ?? null;
}

const rideDetails = new Map([
  [
    'ride-1',
    {
      id: 'ride-1',
      originCity: 'Palermo',
      destinationCity: 'Retiro',
      departureAt: new Date().toISOString(),
      seatPriceArsCents: 2500,
      driverId: 'user-cecilia',
      driverName: 'Cecilia Greirson',
      driverInitials: 'CG',
      driverRating: 4.9,
      driverTripCount: 27,
      driverLocation: 'Palermo, Buenos Aires',
      seats: 2,
      availableSeats: 1,
      duration: '20m',
      conditions: ['Aire acondicionado', 'Mascotas pequeñas'],
      meetingPoint: 'Esquina de Av. Santa Fe y Callao',
    },
  ],
  [
    'ride-2',
    {
      id: 'ride-2',
      originCity: 'Palermo',
      destinationCity: 'Retiro',
      departureAt: new Date(Date.now() + 3600000).toISOString(),
      seatPriceArsCents: 2200,
      driverId: 'user-manuel',
      driverName: 'Manuel Belgrano',
      driverInitials: 'MB',
      driverRating: 4.7,
      driverTripCount: 43,
      driverLocation: 'Retiro, Buenos Aires',
      seats: 3,
      availableSeats: 2,
      duration: '25m',
      conditions: ['No fumar'],
      meetingPoint: 'Estación Retiro',
    },
  ],
  [
    'ride-3',
    {
      id: 'ride-3',
      originCity: 'Palermo',
      destinationCity: 'Retiro',
      departureAt: new Date(Date.now() + 7200000).toISOString(),
      seatPriceArsCents: 2000,
      driverId: 'user-lucia',
      driverName: 'Lucía Herrera',
      driverInitials: 'LH',
      driverRating: 4.8,
      driverTripCount: 15,
      driverLocation: 'La Plata, Buenos Aires',
      seats: 2,
      availableSeats: 1,
      duration: '22m',
      conditions: ['Música suave'],
      meetingPoint: 'Subte Linea D - Bulnes',
    },
  ],
]);

export const ridesRoutes = new Elysia({ prefix: '/rides' })
  .get('/', () => ({
    items: mockRides,
    total: mockRides.length,
  }))
  .get(
    '/:id',
    async ({ params, status }) => {
      const ride = rideDetails.get(params.id) ?? mockRides.find((r) => r.id === params.id);

      if (!ride) {
        return status(404, { message: 'Ride not found' });
      }

      return { ride };
    },
    {
      params: t.Object({
        id: t.String({ minLength: 1 }),
      }),
    },
  )
  .get(
    '/nearby',
    async ({ query, status }) => {
      const latitude = Number(query.latitude);
      const longitude = Number(query.longitude);
      const radiusMeters = Number(query.radiusMeters);
      const limit = Number(query.limit);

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

      try {
        const rides = await sql<
          Array<{
            id: string;
            originCity: string;
            destinationCity: string;
            departureAt: string;
            seatPriceArsCents: number;
            distanceMeters: number;
            destinationLatitude: number;
            destinationLongitude: number;
            originLatitude: number;
            originLongitude: number;
          }>
        >`
          SELECT
            id::text AS id,
            origin_city AS "originCity",
            destination_city AS "destinationCity",
            departure_at::text AS "departureAt",
            seat_price_ars_cents AS "seatPriceArsCents",
            ST_Distance(
              origin_geom,
              ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography
            )::int AS "distanceMeters",
            ST_Y(destination_geom::geometry) AS "destinationLatitude",
            ST_X(destination_geom::geometry) AS "destinationLongitude",
            ST_Y(origin_geom::geometry) AS "originLatitude",
            ST_X(origin_geom::geometry) AS "originLongitude"
          FROM rides
          WHERE ST_DWithin(
            origin_geom,
            ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography,
            ${radiusMeters}
          )
          ORDER BY "distanceMeters" ASC
          LIMIT ${Number.isNaN(limit) || limit <= 0 ? 25 : Math.min(limit, 100)}
        `;

        const shouldCaptureSearchInsights = await getApiBooleanFeatureFlag(
          'enableRidesNearbyInsights',
          'rides-nearby-anonymous',
        );

        if (shouldCaptureSearchInsights) {
          captureApiEvent({
            distinctId: 'rides-nearby-anonymous',
            event: 'rides searched',
            properties: {
              radiusMeters,
              resultCount: rides.length,
              hasLimit: !Number.isNaN(limit) && limit > 0,
            },
            sendFeatureFlags: true,
          });
        }

        return {
          items: rides.map((ride) => ({
            id: ride.id,
            originCity: ride.originCity,
            destinationCity: ride.destinationCity,
            departureAt: ride.departureAt,
            seatPriceArsCents: ride.seatPriceArsCents,
            distanceMeters: ride.distanceMeters,
            destinationCoords: {
              latitude: Number(ride.destinationLatitude),
              longitude: Number(ride.destinationLongitude),
            },
            originCoords: {
              latitude: Number(ride.originLatitude),
              longitude: Number(ride.originLongitude),
            },
          })),
          total: rides.length,
        };
      } catch (error) {
        captureApiException(error, 'rides-nearby-anonymous', {
          route: '/rides/nearby',
        });

        return status(500, {
          message: 'Could not execute nearby rides query',
        });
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
      const actorUserId = await resolveSessionUserId(request);

      if (!actorUserId) {
        return status(401, {
          message: 'Unauthorized',
        });
      }

      const publishEnabled = await getApiBooleanFeatureFlag('enableRidePublishFlow', actorUserId);

      if (!publishEnabled) {
        return status(503, {
          message: 'Ride publish flow is temporarily disabled',
        });
      }

      const canDrive = await computeCanDrive(actorUserId);

      if (!canDrive.canDrive) {
        return status(403, {
          message:
            canDrive.requiredAction ??
            'You must complete Argentine driver license verification before publishing a trip.',
          code: canDrive.reasonCode,
        });
      }

      const payload = ridePublishSchema.parse(body) as RidePublishInput;
      const ride: RideItem = {
        id: `ride-${Date.now()}`,
        originCity: payload.originCity,
        destinationCity: payload.destinationCity,
        departureAt: payload.departureAt,
        seatPriceArsCents: payload.seatPriceArsCents,
      };
      mockRides.unshift(ride);

      captureApiEvent({
        distinctId: actorUserId,
        event: 'ride created',
        properties: {
          originCity: ride.originCity,
          destinationCity: ride.destinationCity,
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
      }),
    },
  );
