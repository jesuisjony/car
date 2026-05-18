import { Elysia, t } from 'elysia';

import { buildWhatsAppRideLink } from '@car/integrations-ar';
import { ridePublishSchema, type RidePublishInput } from '@car/shared';

import {
  captureApiEvent,
  captureApiException,
  getApiAnalyticsContext,
  getApiBooleanFeatureFlag,
} from '../../lib/analytics';
import { sql } from '../../lib/db';
import { auth } from '../auth/better-auth';
import { computeCanDrive } from '../verification/service';
import { demoRides, demoRideDetails } from '../../fixtures/demo-data';

const luggageCapacityType = t.Object({
  small: t.Number({ minimum: 0, maximum: 20 }),
  medium: t.Number({ minimum: 0, maximum: 20 }),
  large: t.Number({ minimum: 0, maximum: 20 }),
});

async function resolveSessionUserId(request: Request): Promise<string | null> {
  const session = await auth.api.getSession({ headers: request.headers });
  return session?.user.id ?? null;
}

export const ridesRoutes = new Elysia({ prefix: '/rides' })
  .get('/', () => ({
    items: demoRides,
    total: demoRides.length,
  }))
  .get(
    '/:id',
    async ({ params, status }) => {
      const ride = demoRideDetails.get(params.id) ?? demoRides.find((r) => r.id === params.id);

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
    async ({ query, request, status }) => {
      const analyticsContext = getApiAnalyticsContext(request, 'rides-nearby-anonymous');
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
            luggageSmallCount: number;
            luggageMediumCount: number;
            luggageLargeCount: number;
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
            luggage_small_count AS "luggageSmallCount",
            luggage_medium_count AS "luggageMediumCount",
            luggage_large_count AS "luggageLargeCount",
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
          analyticsContext.distinctId,
        );

        if (shouldCaptureSearchInsights) {
          captureApiEvent({
            ...analyticsContext,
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
            luggageCapacity: {
              small: ride.luggageSmallCount,
              medium: ride.luggageMediumCount,
              large: ride.luggageLargeCount,
            },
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
        captureApiException(
          error,
          analyticsContext.distinctId,
          {
            route: '/rides/nearby',
          },
          analyticsContext.sessionId,
        );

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
      const ride = {
        id: `ride-${Date.now()}`,
        originCity: payload.originCity,
        destinationCity: payload.destinationCity,
        departureAt: payload.departureAt,
        availableSeats: payload.availableSeats,
        luggageCapacity: payload.luggageCapacity,
        seatPriceArsCents: payload.seatPriceArsCents,
      };
      demoRides.unshift(ride);

      captureApiEvent({
        distinctId: actorUserId,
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
