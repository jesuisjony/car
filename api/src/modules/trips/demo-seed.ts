import { eq, inArray } from 'drizzle-orm';

import { env } from '../../config/env';
import {
  createDemoRideMapGeometry,
  createRouteLineStringWkt,
  demoCitySearchItems,
} from '../../fixtures/demo-data';
import {
  cities,
  tripParticipants,
  trips,
  tripReviews,
  userRatingStats,
  users,
} from '../../db/schema';
import { db } from '../../lib/db';

let demoTripsSeedPromise: Promise<void> | null = null;

function isMissingTripsSchemaError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const errorWithCode = error as Error & { code?: string };
  return (
    errorWithCode.code === '42P01' ||
    error.message.includes('relation "trips" does not exist') ||
    error.message.includes('relation "trip_participants" does not exist') ||
    error.message.includes('relation "trip_reviews" does not exist')
  );
}

type DemoUserEmail =
  | 'driver.verified@demo.car.test'
  | 'driver.upgrade@demo.car.test'
  | 'passenger.cecilia@demo.car.test'
  | 'passenger.marcos@demo.car.test'
  | 'admin.super@demo.car.test'
  | 'admin.moderator@demo.car.test';

const demoUserEmailToFixtureId: Record<DemoUserEmail, string> = {
  'driver.verified@demo.car.test': 'user-manuel',
  'driver.upgrade@demo.car.test': 'user-lucia',
  'passenger.cecilia@demo.car.test': 'user-cecilia',
  'passenger.marcos@demo.car.test': 'user-marcos',
  'admin.super@demo.car.test': 'user-superadmin',
  'admin.moderator@demo.car.test': 'user-moderator',
};

async function findDemoUserIdsByEmail(): Promise<Map<DemoUserEmail, string>> {
  const emails = Object.keys(demoUserEmailToFixtureId) as DemoUserEmail[];
  const rows = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(inArray(users.email, emails));

  const map = new Map<DemoUserEmail, string>();
  for (const row of rows) {
    const email = row.email.toLowerCase() as DemoUserEmail;
    map.set(email, row.id);
  }
  return map;
}

async function seedDemoCities(): Promise<Map<string, string>> {
  const cityMap = new Map<string, string>();

  for (const city of demoCitySearchItems) {
    const [inserted] = await db
      .insert(cities)
      .values({
        countryCode: city.countryCode,
        admin1Name: city.admin1Name,
        name: city.name,
        slug: city.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        searchName: city.name.toLowerCase().replace(/[^a-z0-9]+/g, ' '),
        latitude: city.latitude,
        longitude: city.longitude,
        center: { latitude: city.latitude, longitude: city.longitude },
        population: city.population,
        featureCode: city.featureCode,
      })
      .onConflictDoNothing({
        target: [cities.countryCode, cities.admin1Code, cities.slug],
      })
      .returning({ id: cities.id, name: cities.name });

    if (inserted) {
      cityMap.set(inserted.name, inserted.id);
    } else {
      const existing = await db
        .select({ id: cities.id, name: cities.name })
        .from(cities)
        .where(eq(cities.name, city.name))
        .limit(1);
      if (existing[0]) {
        cityMap.set(existing[0].name, existing[0].id);
      }
    }
  }

  return cityMap;
}

function hoursFromNow(hours: number): Date {
  return new Date(Date.now() + hours * 3600000);
}

function hoursAgo(hours: number): Date {
  return new Date(Date.now() - hours * 3600000);
}

type DemoTripSeed = {
  driverEmail: DemoUserEmail;
  originCity: string;
  destinationCity: string;
  pickupPointName: string;
  dropoffPointName: string;
  departureAt: Date;
  availableSeats: number;
  seatPriceArsCents: number;
  status: 'published' | 'full' | 'completed' | 'cancelled' | 'draft';
};

type DemoParticipantSeed = {
  userEmail: DemoUserEmail;
  role: 'driver' | 'passenger';
  status: 'requested' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';
  seatsReserved?: number;
};

type DemoReviewSeed = {
  authorEmail: DemoUserEmail;
  authorRole: 'driver' | 'passenger';
  subjectEmail: DemoUserEmail;
  subjectRole: 'driver' | 'passenger';
  score: number;
  comment: string;
};

type DemoTripWithRelations = {
  trip: DemoTripSeed;
  participants: DemoParticipantSeed[];
  reviews?: DemoReviewSeed[];
};

const demoTripsData: DemoTripWithRelations[] = [
  // ── Published trips ──
  {
    trip: {
      driverEmail: 'passenger.cecilia@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'La Plata',
      pickupPointName: 'Palermo, Buenos Aires',
      dropoffPointName: 'La Plata, Buenos Aires',
      departureAt: hoursFromNow(2),
      availableSeats: 2,
      seatPriceArsCents: 12_500_00,
      status: 'published',
    },
    participants: [
      { userEmail: 'passenger.cecilia@demo.car.test', role: 'driver', status: 'confirmed' },
      { userEmail: 'driver.upgrade@demo.car.test', role: 'passenger', status: 'confirmed' },
    ],
  },
  {
    trip: {
      driverEmail: 'driver.verified@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Pinamar',
      pickupPointName: 'Retiro, Buenos Aires',
      dropoffPointName: 'Pinamar, Buenos Aires',
      departureAt: hoursFromNow(8),
      availableSeats: 3,
      seatPriceArsCents: 45_500_00,
      status: 'published',
    },
    participants: [
      { userEmail: 'driver.verified@demo.car.test', role: 'driver', status: 'confirmed' },
      { userEmail: 'passenger.cecilia@demo.car.test', role: 'passenger', status: 'confirmed' },
      { userEmail: 'passenger.marcos@demo.car.test', role: 'passenger', status: 'requested' },
    ],
  },
  {
    trip: {
      driverEmail: 'driver.upgrade@demo.car.test',
      originCity: 'La Plata',
      destinationCity: 'Santa Fe',
      pickupPointName: 'La Plata, Buenos Aires',
      dropoffPointName: 'Santa Fe, Santa Fe',
      departureAt: hoursFromNow(14),
      availableSeats: 2,
      seatPriceArsCents: 68_000_00,
      status: 'published',
    },
    participants: [
      { userEmail: 'driver.upgrade@demo.car.test', role: 'driver', status: 'confirmed' },
      { userEmail: 'driver.verified@demo.car.test', role: 'passenger', status: 'confirmed' },
    ],
  },
  {
    trip: {
      driverEmail: 'passenger.cecilia@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Mar del Plata',
      pickupPointName: 'Puerto Madero, Buenos Aires',
      dropoffPointName: 'Mar del Plata, Buenos Aires',
      departureAt: hoursFromNow(20),
      availableSeats: 3,
      seatPriceArsCents: 35_000_00,
      status: 'published',
    },
    participants: [
      { userEmail: 'passenger.cecilia@demo.car.test', role: 'driver', status: 'confirmed' },
    ],
  },
  {
    trip: {
      driverEmail: 'passenger.marcos@demo.car.test',
      originCity: 'Rosario',
      destinationCity: 'Buenos Aires',
      pickupPointName: 'Rosario, Santa Fe',
      dropoffPointName: 'Retiro, Buenos Aires',
      departureAt: hoursFromNow(4),
      availableSeats: 2,
      seatPriceArsCents: 15_000_00,
      status: 'published',
    },
    participants: [
      { userEmail: 'passenger.marcos@demo.car.test', role: 'driver', status: 'confirmed' },
      { userEmail: 'driver.upgrade@demo.car.test', role: 'passenger', status: 'confirmed' },
    ],
  },
  {
    trip: {
      driverEmail: 'driver.verified@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Córdoba',
      pickupPointName: 'Buenos Aires',
      dropoffPointName: 'Córdoba, Córdoba',
      departureAt: hoursFromNow(24),
      availableSeats: 4,
      seatPriceArsCents: 55_000_00,
      status: 'published',
    },
    participants: [
      { userEmail: 'driver.verified@demo.car.test', role: 'driver', status: 'confirmed' },
      { userEmail: 'passenger.cecilia@demo.car.test', role: 'passenger', status: 'confirmed' },
      { userEmail: 'passenger.marcos@demo.car.test', role: 'passenger', status: 'confirmed' },
    ],
  },
  // Edge case: 1 seat left, expensive
  {
    trip: {
      driverEmail: 'driver.upgrade@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Bariloche',
      pickupPointName: 'Buenos Aires',
      dropoffPointName: 'Bariloche, Río Negro',
      departureAt: hoursFromNow(48),
      availableSeats: 1,
      seatPriceArsCents: 85_000_00,
      status: 'published',
    },
    participants: [
      { userEmail: 'driver.upgrade@demo.car.test', role: 'driver', status: 'confirmed' },
    ],
  },
  // Edge case: very expensive, long route
  {
    trip: {
      driverEmail: 'passenger.cecilia@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Mendoza',
      pickupPointName: 'Belgrano, Buenos Aires',
      dropoffPointName: 'Mendoza, Mendoza',
      departureAt: hoursFromNow(72),
      availableSeats: 2,
      seatPriceArsCents: 120_000_00,
      status: 'published',
    },
    participants: [
      { userEmail: 'passenger.cecilia@demo.car.test', role: 'driver', status: 'confirmed' },
      { userEmail: 'driver.verified@demo.car.test', role: 'passenger', status: 'requested' },
    ],
  },
  // ── Full trip ──
  {
    trip: {
      driverEmail: 'driver.verified@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Pinamar',
      pickupPointName: 'Buenos Aires',
      dropoffPointName: 'Pinamar, Buenos Aires',
      departureAt: hoursFromNow(10),
      availableSeats: 1,
      seatPriceArsCents: 45_500_00,
      status: 'full',
    },
    participants: [
      { userEmail: 'driver.verified@demo.car.test', role: 'driver', status: 'confirmed' },
      { userEmail: 'passenger.cecilia@demo.car.test', role: 'passenger', status: 'confirmed' },
      { userEmail: 'driver.upgrade@demo.car.test', role: 'passenger', status: 'confirmed' },
      { userEmail: 'passenger.marcos@demo.car.test', role: 'passenger', status: 'confirmed' },
    ],
  },
  // ── Completed trips ──
  {
    trip: {
      driverEmail: 'driver.upgrade@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'La Plata',
      pickupPointName: 'Buenos Aires',
      dropoffPointName: 'La Plata, Buenos Aires',
      departureAt: hoursAgo(48),
      availableSeats: 1,
      seatPriceArsCents: 12_500_00,
      status: 'completed',
    },
    participants: [
      { userEmail: 'driver.upgrade@demo.car.test', role: 'driver', status: 'completed' },
      { userEmail: 'passenger.cecilia@demo.car.test', role: 'passenger', status: 'completed' },
      { userEmail: 'driver.verified@demo.car.test', role: 'passenger', status: 'completed' },
    ],
    reviews: [
      {
        authorEmail: 'passenger.cecilia@demo.car.test',
        authorRole: 'passenger',
        subjectEmail: 'driver.upgrade@demo.car.test',
        subjectRole: 'driver',
        score: 5,
        comment: 'Excelente viaje. Lucía fue muy amable y puntual.',
      },
      {
        authorEmail: 'driver.verified@demo.car.test',
        authorRole: 'passenger',
        subjectEmail: 'driver.upgrade@demo.car.test',
        subjectRole: 'driver',
        score: 4,
        comment: 'Muy buen conductor, recomendable.',
      },
      {
        authorEmail: 'driver.upgrade@demo.car.test',
        authorRole: 'driver',
        subjectEmail: 'passenger.cecilia@demo.car.test',
        subjectRole: 'passenger',
        score: 4,
        comment: 'Buena pasajera, puntual y amable.',
      },
      {
        authorEmail: 'driver.upgrade@demo.car.test',
        authorRole: 'driver',
        subjectEmail: 'driver.verified@demo.car.test',
        subjectRole: 'passenger',
        score: 5,
        comment: 'Manuel es un excelente copiloto.',
      },
    ],
  },
  {
    trip: {
      driverEmail: 'driver.verified@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Pinamar',
      pickupPointName: 'Buenos Aires',
      dropoffPointName: 'Pinamar, Buenos Aires',
      departureAt: hoursAgo(120),
      availableSeats: 1,
      seatPriceArsCents: 47_000_00,
      status: 'completed',
    },
    participants: [
      { userEmail: 'driver.verified@demo.car.test', role: 'driver', status: 'completed' },
      { userEmail: 'driver.upgrade@demo.car.test', role: 'passenger', status: 'completed' },
    ],
    reviews: [
      {
        authorEmail: 'driver.upgrade@demo.car.test',
        authorRole: 'passenger',
        subjectEmail: 'driver.verified@demo.car.test',
        subjectRole: 'driver',
        score: 5,
        comment: 'Super recomendable. Auto impecable y viaje tranquilo.',
      },
      {
        authorEmail: 'driver.verified@demo.car.test',
        authorRole: 'driver',
        subjectEmail: 'driver.upgrade@demo.car.test',
        subjectRole: 'passenger',
        score: 5,
        comment: 'Gran pasajera, muy respetuosa.',
      },
    ],
  },
  {
    trip: {
      driverEmail: 'passenger.cecilia@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Santa Fe',
      pickupPointName: 'Buenos Aires',
      dropoffPointName: 'Santa Fe, Santa Fe',
      departureAt: hoursAgo(240),
      availableSeats: 1,
      seatPriceArsCents: 72_000_00,
      status: 'completed',
    },
    participants: [
      { userEmail: 'passenger.cecilia@demo.car.test', role: 'driver', status: 'completed' },
      { userEmail: 'passenger.marcos@demo.car.test', role: 'passenger', status: 'completed' },
      { userEmail: 'driver.upgrade@demo.car.test', role: 'passenger', status: 'completed' },
    ],
    reviews: [
      {
        authorEmail: 'passenger.marcos@demo.car.test',
        authorRole: 'passenger',
        subjectEmail: 'passenger.cecilia@demo.car.test',
        subjectRole: 'driver',
        score: 4,
        comment: 'Buen conductor, viaje seguro.',
      },
      {
        authorEmail: 'driver.upgrade@demo.car.test',
        authorRole: 'passenger',
        subjectEmail: 'passenger.cecilia@demo.car.test',
        subjectRole: 'driver',
        score: 5,
        comment: 'Increíble viaje. Cecilia es la mejor.',
      },
      {
        authorEmail: 'passenger.cecilia@demo.car.test',
        authorRole: 'driver',
        subjectEmail: 'passenger.marcos@demo.car.test',
        subjectRole: 'passenger',
        score: 3,
        comment: 'Llegó 10 minutos tarde al punto de encuentro.',
      },
      {
        authorEmail: 'passenger.cecilia@demo.car.test',
        authorRole: 'driver',
        subjectEmail: 'driver.upgrade@demo.car.test',
        subjectRole: 'passenger',
        score: 5,
        comment: 'Lucía es una pasajera excelente.',
      },
    ],
  },
  // ── Cancelled trip ──
  {
    trip: {
      driverEmail: 'driver.upgrade@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Mar del Plata',
      pickupPointName: 'Buenos Aires',
      dropoffPointName: 'Mar del Plata, Buenos Aires',
      departureAt: hoursAgo(72),
      availableSeats: 1,
      seatPriceArsCents: 36_000_00,
      status: 'cancelled',
    },
    participants: [
      { userEmail: 'driver.upgrade@demo.car.test', role: 'driver', status: 'confirmed' },
      { userEmail: 'passenger.cecilia@demo.car.test', role: 'passenger', status: 'cancelled' },
    ],
  },
  // ── Draft trip ──
  {
    trip: {
      driverEmail: 'driver.verified@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Mendoza',
      pickupPointName: 'Buenos Aires',
      dropoffPointName: 'Mendoza, Mendoza',
      departureAt: hoursFromNow(96),
      availableSeats: 4,
      seatPriceArsCents: 95_000_00,
      status: 'draft',
    },
    participants: [
      { userEmail: 'driver.verified@demo.car.test', role: 'driver', status: 'confirmed' },
    ],
  },
];

function buildTripInsertValues(
  seed: DemoTripSeed,
  userIdMap: Map<DemoUserEmail, string>,
  cityIdMap: Map<string, string>,
) {
  const driverUserId = userIdMap.get(seed.driverEmail);
  if (!driverUserId) {
    throw new Error(`Demo user not found for email: ${seed.driverEmail}`);
  }

  const { originCoords, destinationCoords, routeCoordinates } = createDemoRideMapGeometry(
    seed.originCity,
    seed.destinationCity,
  );

  const pickupCityId = cityIdMap.get(seed.originCity) ?? null;
  const destinationCityId = cityIdMap.get(seed.destinationCity) ?? null;

  // Approximate distance/duration for demo
  const latDelta = destinationCoords.latitude - originCoords.latitude;
  const lonDelta = destinationCoords.longitude - originCoords.longitude;
  const approxDistanceMeters = Math.round(
    Math.sqrt(latDelta * latDelta + lonDelta * lonDelta) * 111_000,
  );
  const approxDurationSeconds = Math.round(approxDistanceMeters / 22.2); // ~80 km/h avg

  return {
    driverUserId,
    status: seed.status,
    pickupCityId,
    destinationCityId,
    pickupPointName: seed.pickupPointName,
    pickupPointLatitude: originCoords.latitude,
    pickupPointLongitude: originCoords.longitude,
    pickupPointGeom: originCoords,
    dropoffPointName: seed.dropoffPointName,
    dropoffPointLatitude: destinationCoords.latitude,
    dropoffPointLongitude: destinationCoords.longitude,
    dropoffPointGeom: destinationCoords,
    routeGeom: createRouteLineStringWkt(routeCoordinates),
    routePolyline: 'demo',
    routeDistanceMeters: approxDistanceMeters,
    routeDurationSeconds: approxDurationSeconds,
    departureAt: seed.departureAt,
    availableSeats: seed.availableSeats,
    seatPriceArsCents: seed.seatPriceArsCents,
  };
}

async function seedDemoTripsAndRelations(): Promise<void> {
  if (env.NODE_ENV !== 'development') {
    return;
  }

  const userIdMap = await findDemoUserIdsByEmail();

  // Skip if demo users are not yet seeded
  if (userIdMap.size === 0) {
    return;
  }

  // Check if demo trips already exist (idempotency)
  const existingDriverIds = Array.from(userIdMap.values());
  const existingTrips = await db
    .select({ id: trips.id })
    .from(trips)
    .where(inArray(trips.driverUserId, existingDriverIds))
    .limit(1);

  if (existingTrips.length > 0) {
    return;
  }

  const cityIdMap = await seedDemoCities();

  for (const item of demoTripsData) {
    const [insertedTrip] = await db
      .insert(trips)
      .values(buildTripInsertValues(item.trip, userIdMap, cityIdMap))
      .returning({ id: trips.id });

    if (!insertedTrip) {
      continue;
    }

    // Insert participants
    for (const participant of item.participants) {
      const userId = userIdMap.get(participant.userEmail);
      if (!userId) continue;

      const now = new Date();
      const confirmedAt = participant.status !== 'requested' ? now : null;
      const completedAt = participant.status === 'completed' ? now : null;
      const cancelledAt = participant.status === 'cancelled' ? now : null;

      await db.insert(tripParticipants).values({
        tripId: insertedTrip.id,
        userId,
        role: participant.role,
        status: participant.status,
        seatsReserved: participant.seatsReserved ?? 1,
        confirmedAt,
        completedAt,
        cancelledAt,
      });
    }

    // Insert reviews for completed trips
    if (item.reviews) {
      for (const review of item.reviews) {
        const authorUserId = userIdMap.get(review.authorEmail);
        const subjectUserId = userIdMap.get(review.subjectEmail);
        if (!authorUserId || !subjectUserId) continue;

        await db.insert(tripReviews).values({
          tripId: insertedTrip.id,
          authorUserId,
          subjectUserId,
          authorRole: review.authorRole,
          subjectRole: review.subjectRole,
          score: review.score,
          comment: review.comment,
          editableUntil: new Date(Date.now() + 30 * 24 * 3600000),
        });
      }
    }
  }

  // Seed aggregated rating stats based on the reviews we just inserted
  await seedDemoRatingStats();
}

async function seedDemoRatingStats(): Promise<void> {
  // Collect all review data from the inserted rows
  const allReviews = await db
    .select({
      subjectUserId: tripReviews.subjectUserId,
      subjectRole: tripReviews.subjectRole,
      score: tripReviews.score,
      comment: tripReviews.comment,
    })
    .from(tripReviews);

  const statsMap = new Map<string, { total: number; count: number; comments: number }>();

  for (const review of allReviews) {
    const key = `${review.subjectUserId}:${review.subjectRole}`;
    const current = statsMap.get(key) ?? { total: 0, count: 0, comments: 0 };
    current.total += review.score;
    current.count += 1;
    if (review.comment && review.comment.trim().length > 0) {
      current.comments += 1;
    }
    statsMap.set(key, current);
  }

  for (const [key, data] of statsMap) {
    const [userId, role] = key.split(':') as [string, 'driver' | 'passenger'];
    const avg = data.count > 0 ? data.total / data.count : 0;

    await db
      .insert(userRatingStats)
      .values({
        userId,
        receivedRole: role,
        averageScore: avg,
        ratingsCount: data.count,
        commentsCount: data.comments,
      })
      .onConflictDoUpdate({
        target: [userRatingStats.userId, userRatingStats.receivedRole],
        set: {
          averageScore: avg,
          ratingsCount: data.count,
          commentsCount: data.comments,
          updatedAt: new Date(),
        },
      });
  }
}

export async function ensureDemoTripsSeeded(): Promise<void> {
  if (env.NODE_ENV !== 'development') {
    return;
  }

  if (!demoTripsSeedPromise) {
    demoTripsSeedPromise = seedDemoTripsAndRelations().catch((error) => {
      demoTripsSeedPromise = null;
      if (isMissingTripsSchemaError(error)) {
        console.warn('[demo-seed] Skipping trip seed because trip tables are not migrated yet.');
        return;
      }
      throw error;
    });
  }

  await demoTripsSeedPromise;
}
