import { Elysia, t } from 'elysia';

import { auth } from '../auth/better-auth';

async function resolveSessionUserId(request: Request): Promise<string | null> {
  const session = await auth.api.getSession({ headers: request.headers });
  return session?.user.id ?? null;
}

const upcomingTrips = [
  {
    id: 'trip-201',
    origin: 'Buenos Aires',
    destination: 'Pinamar',
    departureTime: '08:30',
    arrivalTime: '12:30',
    duration: '4h',
    price: 18500,
    currency: 'ARS',
    driverId: 'user-manuel',
    driverName: 'Manuel Belgrano',
    driverInitials: 'MB',
    driverRating: 4.7,
    seats: 3,
    availableSeats: 1,
    date: 'Sábado 17 de mayo',
    status: 'upcoming',
    conditions: ['No fumar'],
  },
  {
    id: 'trip-202',
    origin: 'Palermo',
    destination: 'Retiro',
    departureTime: '18:45',
    arrivalTime: '19:05',
    duration: '20m',
    price: 2500,
    currency: 'ARS',
    driverId: 'user-cecilia',
    driverName: 'Cecilia Greirson',
    driverInitials: 'CG',
    driverRating: 4.9,
    seats: 2,
    availableSeats: 1,
    date: 'Hoy',
    status: 'upcoming',
    conditions: ['Aire acondicionado'],
  },
];

const historyTrips = [
  {
    id: 'trip-301',
    origin: 'Retiro, Buenos Aires',
    destination: 'Mar del Plata',
    departureTime: '10:00',
    arrivalTime: '14:00',
    duration: '4h',
    price: 12400,
    currency: 'ARS',
    driverId: 'user-cecilia',
    driverName: 'Cecilia Greirson',
    driverInitials: 'CG',
    driverRating: 4.9,
    seats: 2,
    availableSeats: 0,
    date: '15 Dic 2025',
    status: 'completed',
    conditions: [],
  },
  {
    id: 'trip-302',
    origin: 'La Plata',
    destination: 'Córdoba',
    departureTime: '06:00',
    arrivalTime: '12:30',
    duration: '6h 30m',
    price: 28000,
    currency: 'ARS',
    driverId: 'user-manuel',
    driverName: 'Manuel Belgrano',
    driverInitials: 'MB',
    driverRating: 4.7,
    seats: 4,
    availableSeats: 0,
    date: '10 Nov 2025',
    status: 'completed',
    conditions: [],
  },
  {
    id: 'trip-303',
    origin: 'Rosario',
    destination: 'Buenos Aires',
    departureTime: '14:00',
    arrivalTime: '17:30',
    duration: '3h 30m',
    price: 15000,
    currency: 'ARS',
    driverId: 'user-lucia',
    driverName: 'Lucía Herrera',
    driverInitials: 'LH',
    driverRating: 4.8,
    seats: 3,
    availableSeats: 0,
    date: '5 Oct 2025',
    status: 'cancelled',
    conditions: [],
  },
];

const activeTrip = {
  id: 'trip-401',
  origin: 'Retiro, Buenos Aires',
  destination: 'Mar del Plata',
  departureTime: '08:30',
  arrivalTime: '12:30',
  duration: '4h',
  price: 12400,
  currency: 'ARS',
  driverId: 'user-cecilia',
  driverName: 'Cecilia Greirson',
  driverInitials: 'CG',
  driverRating: 4.9,
  seats: 2,
  availableSeats: 0,
  date: 'Hoy',
  status: 'active',
  conditions: ['No fumar'],
};

export const tripsRoutes = new Elysia({ prefix: '/trips' })
  .get('/upcoming', async ({ request, status }) => {
    const userId = await resolveSessionUserId(request);

    if (!userId) {
      return status(401, { message: 'Unauthorized' });
    }

    return { items: upcomingTrips, total: upcomingTrips.length };
  })
  .get('/history', async ({ request, status }) => {
    const userId = await resolveSessionUserId(request);

    if (!userId) {
      return status(401, { message: 'Unauthorized' });
    }

    return { items: historyTrips, total: historyTrips.length };
  })
  .get('/active', async ({ request, status }) => {
    const userId = await resolveSessionUserId(request);

    if (!userId) {
      return status(401, { message: 'Unauthorized' });
    }

    return { trip: activeTrip };
  })
  .get(
    '/:id',
    async ({ params, status }) => {
      const allTrips = [...upcomingTrips, ...historyTrips, activeTrip];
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
