import { and, eq, inArray } from 'drizzle-orm';

import { env } from '../../config/env';
import {
  createDemoTripMapGeometry,
  createRouteLineStringWkt,
  demoCitySearchItems,
} from '../../fixtures/demo-data';
import { encodePolyline } from './route-geometry';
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

function todayAt(hour: number, minute: number = 0): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute);
}

function tomorrowAt(hour: number, minute: number = 0): Date {
  const date = todayAt(hour, minute);
  date.setDate(date.getDate() + 1);
  return date;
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

export const demoTripsData: DemoTripWithRelations[] = [
  // ── Published trips: all destinations, multiple times today ──
  {
    trip: {
      driverEmail: 'passenger.cecilia@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Mar del Plata',
      pickupPointName: 'Puerto Madero, Buenos Aires',
      dropoffPointName: 'Mar del Plata, Buenos Aires',
      departureAt: todayAt(14, 0),
      availableSeats: 2,
      seatPriceArsCents: 35_000_00,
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
      departureAt: tomorrowAt(16, 0),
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
      originCity: 'Buenos Aires',
      destinationCity: 'Santa Fe',
      pickupPointName: 'Palermo, Buenos Aires',
      dropoffPointName: 'Santa Fe, Santa Fe',
      departureAt: todayAt(18, 0),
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
      driverEmail: 'passenger.marcos@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Rosario',
      pickupPointName: 'Buenos Aires',
      dropoffPointName: 'Rosario, Santa Fe',
      departureAt: todayAt(15, 0),
      availableSeats: 2,
      seatPriceArsCents: 42_000_00,
      status: 'published',
    },
    participants: [
      { userEmail: 'passenger.marcos@demo.car.test', role: 'driver', status: 'confirmed' },
      { userEmail: 'passenger.cecilia@demo.car.test', role: 'passenger', status: 'confirmed' },
    ],
  },
  {
    trip: {
      driverEmail: 'passenger.cecilia@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Mar de Ajo',
      pickupPointName: 'Belgrano, Buenos Aires',
      dropoffPointName: 'Mar de Ajo, Buenos Aires',
      departureAt: todayAt(17, 0),
      availableSeats: 3,
      seatPriceArsCents: 32_000_00,
      status: 'published',
    },
    participants: [
      { userEmail: 'passenger.cecilia@demo.car.test', role: 'driver', status: 'confirmed' },
      { userEmail: 'driver.verified@demo.car.test', role: 'passenger', status: 'confirmed' },
    ],
  },
  {
    trip: {
      driverEmail: 'driver.verified@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Pilar',
      pickupPointName: 'Villa Crespo, Buenos Aires',
      dropoffPointName: 'Pilar, Buenos Aires',
      departureAt: todayAt(13, 0),
      availableSeats: 4,
      seatPriceArsCents: 12_500_00,
      status: 'published',
    },
    participants: [
      { userEmail: 'driver.verified@demo.car.test', role: 'driver', status: 'confirmed' },
      { userEmail: 'passenger.marcos@demo.car.test', role: 'passenger', status: 'confirmed' },
      { userEmail: 'driver.upgrade@demo.car.test', role: 'passenger', status: 'confirmed' },
    ],
  },
  {
    trip: {
      driverEmail: 'driver.upgrade@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Mar del Plata',
      pickupPointName: 'Recoleta, Buenos Aires',
      dropoffPointName: 'Mar del Plata, Buenos Aires',
      departureAt: todayAt(20, 0),
      availableSeats: 1,
      seatPriceArsCents: 38_000_00,
      status: 'published',
    },
    participants: [
      { userEmail: 'driver.upgrade@demo.car.test', role: 'driver', status: 'confirmed' },
    ],
  },
  {
    trip: {
      driverEmail: 'passenger.marcos@demo.car.test',
      originCity: 'Rosario',
      destinationCity: 'Buenos Aires',
      pickupPointName: 'Rosario, Santa Fe',
      dropoffPointName: 'Retiro, Buenos Aires',
      departureAt: todayAt(19, 0),
      availableSeats: 2,
      seatPriceArsCents: 40_000_00,
      status: 'published',
    },
    participants: [
      { userEmail: 'passenger.marcos@demo.car.test', role: 'driver', status: 'confirmed' },
      { userEmail: 'passenger.cecilia@demo.car.test', role: 'passenger', status: 'requested' },
    ],
  },
  {
    trip: {
      driverEmail: 'passenger.cecilia@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Pinamar',
      pickupPointName: 'Aeroparque, Buenos Aires',
      dropoffPointName: 'Pinamar, Buenos Aires',
      departureAt: todayAt(21, 0),
      availableSeats: 2,
      seatPriceArsCents: 46_000_00,
      status: 'published',
    },
    participants: [
      { userEmail: 'passenger.cecilia@demo.car.test', role: 'driver', status: 'confirmed' },
      { userEmail: 'driver.verified@demo.car.test', role: 'passenger', status: 'confirmed' },
    ],
  },
  {
    trip: {
      driverEmail: 'driver.verified@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Santa Fe',
      pickupPointName: 'Buenos Aires',
      dropoffPointName: 'Santa Fe, Santa Fe',
      departureAt: todayAt(22, 0),
      availableSeats: 3,
      seatPriceArsCents: 65_000_00,
      status: 'published',
    },
    participants: [
      { userEmail: 'driver.verified@demo.car.test', role: 'driver', status: 'confirmed' },
      { userEmail: 'passenger.marcos@demo.car.test', role: 'passenger', status: 'confirmed' },
    ],
  },
  {
    trip: {
      driverEmail: 'driver.upgrade@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Mar de Ajo',
      pickupPointName: 'La Plata, Buenos Aires',
      dropoffPointName: 'Mar de Ajo, Buenos Aires',
      departureAt: todayAt(12, 0),
      availableSeats: 2,
      seatPriceArsCents: 30_000_00,
      status: 'published',
    },
    participants: [
      { userEmail: 'driver.upgrade@demo.car.test', role: 'driver', status: 'confirmed' },
      { userEmail: 'passenger.marcos@demo.car.test', role: 'passenger', status: 'confirmed' },
    ],
  },
  {
    trip: {
      driverEmail: 'passenger.marcos@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Pilar',
      pickupPointName: 'Buenos Aires',
      dropoffPointName: 'Pilar, Buenos Aires',
      departureAt: todayAt(11, 0),
      availableSeats: 3,
      seatPriceArsCents: 11_000_00,
      status: 'published',
    },
    participants: [
      { userEmail: 'passenger.marcos@demo.car.test', role: 'driver', status: 'confirmed' },
      { userEmail: 'driver.upgrade@demo.car.test', role: 'passenger', status: 'confirmed' },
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
      departureAt: todayAt(19, 0),
      availableSeats: 0,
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
  // ── Completed trips: morning hours ──
  {
    trip: {
      driverEmail: 'passenger.cecilia@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Mar del Plata',
      pickupPointName: 'Palermo, Buenos Aires',
      dropoffPointName: 'Mar del Plata, Buenos Aires',
      departureAt: todayAt(6, 0),
      availableSeats: 0,
      seatPriceArsCents: 36_000_00,
      status: 'completed',
    },
    participants: [
      { userEmail: 'passenger.cecilia@demo.car.test', role: 'driver', status: 'completed' },
      { userEmail: 'driver.upgrade@demo.car.test', role: 'passenger', status: 'completed' },
      { userEmail: 'passenger.marcos@demo.car.test', role: 'passenger', status: 'completed' },
    ],
    reviews: [
      {
        authorEmail: 'driver.upgrade@demo.car.test',
        authorRole: 'passenger',
        subjectEmail: 'passenger.cecilia@demo.car.test',
        subjectRole: 'driver',
        score: 5,
        comment: 'Excelente viaje a Mar del Plata. Cecilia fue muy amable y puntual.',
      },
      {
        authorEmail: 'passenger.marcos@demo.car.test',
        authorRole: 'passenger',
        subjectEmail: 'passenger.cecilia@demo.car.test',
        subjectRole: 'driver',
        score: 4,
        comment: 'Buen conductor, auto limpio y viaje tranquilo.',
      },
      {
        authorEmail: 'passenger.cecilia@demo.car.test',
        authorRole: 'driver',
        subjectEmail: 'driver.upgrade@demo.car.test',
        subjectRole: 'passenger',
        score: 4,
        comment: 'Buena pasajera, puntual y amable.',
      },
      {
        authorEmail: 'passenger.cecilia@demo.car.test',
        authorRole: 'driver',
        subjectEmail: 'passenger.marcos@demo.car.test',
        subjectRole: 'passenger',
        score: 5,
        comment: 'Marcos es un excelente copiloto.',
      },
    ],
  },
  {
    trip: {
      driverEmail: 'driver.verified@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Pinamar',
      pickupPointName: 'Retiro, Buenos Aires',
      dropoffPointName: 'Pinamar, Buenos Aires',
      departureAt: todayAt(7, 0),
      availableSeats: 0,
      seatPriceArsCents: 47_000_00,
      status: 'completed',
    },
    participants: [
      { userEmail: 'driver.verified@demo.car.test', role: 'driver', status: 'completed' },
      { userEmail: 'passenger.cecilia@demo.car.test', role: 'passenger', status: 'completed' },
      { userEmail: 'driver.upgrade@demo.car.test', role: 'passenger', status: 'completed' },
    ],
    reviews: [
      {
        authorEmail: 'passenger.cecilia@demo.car.test',
        authorRole: 'passenger',
        subjectEmail: 'driver.verified@demo.car.test',
        subjectRole: 'driver',
        score: 5,
        comment: 'Super recomendable. Manuel es un gran conductor.',
      },
      {
        authorEmail: 'driver.upgrade@demo.car.test',
        authorRole: 'passenger',
        subjectEmail: 'driver.verified@demo.car.test',
        subjectRole: 'driver',
        score: 5,
        comment: 'Viaje impecable. Auto muy cómodo.',
      },
      {
        authorEmail: 'driver.verified@demo.car.test',
        authorRole: 'driver',
        subjectEmail: 'passenger.cecilia@demo.car.test',
        subjectRole: 'passenger',
        score: 5,
        comment: 'Cecilia es una pasajera excelente.',
      },
      {
        authorEmail: 'driver.verified@demo.car.test',
        authorRole: 'driver',
        subjectEmail: 'driver.upgrade@demo.car.test',
        subjectRole: 'passenger',
        score: 4,
        comment: 'Lucía fue muy respetuosa durante el viaje.',
      },
    ],
  },
  {
    trip: {
      driverEmail: 'driver.upgrade@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Santa Fe',
      pickupPointName: 'Buenos Aires',
      dropoffPointName: 'Santa Fe, Santa Fe',
      departureAt: todayAt(8, 0),
      availableSeats: 0,
      seatPriceArsCents: 70_000_00,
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
        score: 4,
        comment: 'Muy buen viaje. Lucía conduce muy bien.',
      },
      {
        authorEmail: 'driver.verified@demo.car.test',
        authorRole: 'passenger',
        subjectEmail: 'driver.upgrade@demo.car.test',
        subjectRole: 'driver',
        score: 5,
        comment: 'Excelente servicio. Recomiendo.',
      },
      {
        authorEmail: 'driver.upgrade@demo.car.test',
        authorRole: 'driver',
        subjectEmail: 'passenger.cecilia@demo.car.test',
        subjectRole: 'passenger',
        score: 5,
        comment: 'Cecilia es una pasajera muy agradable.',
      },
      {
        authorEmail: 'driver.upgrade@demo.car.test',
        authorRole: 'driver',
        subjectEmail: 'driver.verified@demo.car.test',
        subjectRole: 'passenger',
        score: 5,
        comment: 'Manuel es un gran compañero de viaje.',
      },
    ],
  },
  {
    trip: {
      driverEmail: 'passenger.marcos@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Rosario',
      pickupPointName: 'Buenos Aires',
      dropoffPointName: 'Rosario, Santa Fe',
      departureAt: todayAt(9, 0),
      availableSeats: 0,
      seatPriceArsCents: 43_000_00,
      status: 'completed',
    },
    participants: [
      { userEmail: 'passenger.marcos@demo.car.test', role: 'driver', status: 'completed' },
      { userEmail: 'passenger.cecilia@demo.car.test', role: 'passenger', status: 'completed' },
      { userEmail: 'driver.upgrade@demo.car.test', role: 'passenger', status: 'completed' },
    ],
    reviews: [
      {
        authorEmail: 'passenger.cecilia@demo.car.test',
        authorRole: 'passenger',
        subjectEmail: 'passenger.marcos@demo.car.test',
        subjectRole: 'driver',
        score: 4,
        comment: 'Buen viaje. Marcos fue puntual.',
      },
      {
        authorEmail: 'driver.upgrade@demo.car.test',
        authorRole: 'passenger',
        subjectEmail: 'passenger.marcos@demo.car.test',
        subjectRole: 'driver',
        score: 3,
        comment: 'Viaje OK, pero el auto estaba un poco sucio.',
      },
      {
        authorEmail: 'passenger.marcos@demo.car.test',
        authorRole: 'driver',
        subjectEmail: 'passenger.cecilia@demo.car.test',
        subjectRole: 'passenger',
        score: 5,
        comment: 'Cecilia es una excelente pasajera.',
      },
      {
        authorEmail: 'passenger.marcos@demo.car.test',
        authorRole: 'driver',
        subjectEmail: 'driver.upgrade@demo.car.test',
        subjectRole: 'passenger',
        score: 4,
        comment: 'Lucía fue muy amable durante el viaje.',
      },
    ],
  },
  {
    trip: {
      driverEmail: 'passenger.cecilia@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'La Plata',
      pickupPointName: 'Recoleta, Buenos Aires',
      dropoffPointName: 'La Plata, Buenos Aires',
      departureAt: todayAt(10, 30),
      availableSeats: 0,
      seatPriceArsCents: 14_500_00,
      status: 'completed',
    },
    participants: [
      { userEmail: 'passenger.cecilia@demo.car.test', role: 'driver', status: 'completed' },
      { userEmail: 'driver.verified@demo.car.test', role: 'passenger', status: 'completed' },
    ],
    reviews: [
      {
        authorEmail: 'passenger.cecilia@demo.car.test',
        authorRole: 'driver',
        subjectEmail: 'driver.verified@demo.car.test',
        subjectRole: 'passenger',
        score: 5,
        comment: 'Manuel fue puntual y respetuoso durante todo el viaje.',
      },
    ],
  },
  {
    trip: {
      driverEmail: 'passenger.marcos@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Pilar',
      pickupPointName: 'Belgrano, Buenos Aires',
      dropoffPointName: 'Pilar, Buenos Aires',
      departureAt: todayAt(11, 15),
      availableSeats: 0,
      seatPriceArsCents: 18_000_00,
      status: 'completed',
    },
    participants: [
      { userEmail: 'passenger.marcos@demo.car.test', role: 'driver', status: 'completed' },
      { userEmail: 'driver.verified@demo.car.test', role: 'passenger', status: 'completed' },
    ],
    reviews: [
      {
        authorEmail: 'passenger.marcos@demo.car.test',
        authorRole: 'driver',
        subjectEmail: 'driver.verified@demo.car.test',
        subjectRole: 'passenger',
        score: 5,
        comment: 'Manuel viajó con buena comunicación y llegó a tiempo.',
      },
    ],
  },
  // ── Cancelled trip ──
  {
    trip: {
      driverEmail: 'driver.upgrade@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Mar de Ajo',
      pickupPointName: 'Buenos Aires',
      dropoffPointName: 'Mar de Ajo, Buenos Aires',
      departureAt: todayAt(5, 0),
      availableSeats: 0,
      seatPriceArsCents: 31_000_00,
      status: 'cancelled',
    },
    participants: [
      { userEmail: 'driver.upgrade@demo.car.test', role: 'driver', status: 'confirmed' },
      { userEmail: 'passenger.cecilia@demo.car.test', role: 'passenger', status: 'cancelled' },
      { userEmail: 'passenger.marcos@demo.car.test', role: 'passenger', status: 'cancelled' },
    ],
  },
  // ── Draft trip ──
  {
    trip: {
      driverEmail: 'driver.verified@demo.car.test',
      originCity: 'Buenos Aires',
      destinationCity: 'Pilar',
      pickupPointName: 'Buenos Aires',
      dropoffPointName: 'Pilar, Buenos Aires',
      departureAt: todayAt(23, 0),
      availableSeats: 4,
      seatPriceArsCents: 13_000_00,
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

  const { originCoords, destinationCoords, routeCoordinates } = createDemoTripMapGeometry(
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
    routePolyline: encodePolyline(routeCoordinates),
    routeDistanceMeters: approxDistanceMeters,
    routeDurationSeconds: approxDurationSeconds,
    departureAt: seed.departureAt,
    availableSeats: Math.max(1, seed.availableSeats),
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

  const cityIdMap = await seedDemoCities();

  for (const item of demoTripsData) {
    const tripInsertValues = buildTripInsertValues(item.trip, userIdMap, cityIdMap);
    const existingTrip = await db
      .select({ id: trips.id })
      .from(trips)
      .where(
        and(
          eq(trips.driverUserId, tripInsertValues.driverUserId),
          eq(trips.pickupPointName, tripInsertValues.pickupPointName),
          eq(trips.dropoffPointName, tripInsertValues.dropoffPointName),
          eq(trips.departureAt, tripInsertValues.departureAt),
          eq(trips.status, tripInsertValues.status),
        ),
      )
      .limit(1);

    if (existingTrip[0]) {
      continue;
    }

    const [insertedTrip] = await db
      .insert(trips)
      .values(tripInsertValues)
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

    // Insert reviews for completed trips with staggered dates
    if (item.reviews) {
      let reviewDayOffset = 0;
      for (const review of item.reviews) {
        const authorUserId = userIdMap.get(review.authorEmail);
        const subjectUserId = userIdMap.get(review.subjectEmail);
        if (!authorUserId || !subjectUserId) continue;

        const createdAt = new Date(Date.now() - reviewDayOffset * 24 * 3600000);
        reviewDayOffset += 1;

        await db.insert(tripReviews).values({
          tripId: insertedTrip.id,
          authorUserId,
          subjectUserId,
          authorRole: review.authorRole,
          subjectRole: review.subjectRole,
          score: review.score,
          comment: review.comment,
          createdAt,
          editableUntil: new Date(createdAt.getTime() + 30 * 24 * 3600000),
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
      throw error;
    });
  }

  await demoTripsSeedPromise;
}
