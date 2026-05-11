import { Elysia } from 'elysia';

import { auth } from '../auth/better-auth';

async function resolveSessionUserId(request: Request): Promise<string | null> {
  const session = await auth.api.getSession({ headers: request.headers });
  return session?.user.id ?? null;
}

const driverStats = {
  weeklyEarnings: 12400,
  weeklyChangePercent: 18,
  weeklyTrips: 4,
  co2SavedKg: 12.4,
};

const upcomingDriverTrips = [
  {
    id: 'trip-101',
    origin: 'Buenos Aires',
    destination: 'Pinamar',
    departureTime: '08:30',
    arrivalTime: '12:30',
    duration: '4h',
    price: 2500,
    currency: 'ARS',
    seats: 3,
    availableSeats: 2,
    date: 'Sábado 17 de mayo',
    conditions: ['No fumar', 'Mascotas pequeñas'],
    status: 'upcoming',
  },
];

export const driverRoutes = new Elysia({ prefix: '/driver' })
  .get('/stats', async ({ request, status }) => {
    const userId = await resolveSessionUserId(request);

    if (!userId) {
      return status(401, { message: 'Unauthorized' });
    }

    return { stats: driverStats };
  })
  .get('/upcoming', async ({ request, status }) => {
    const userId = await resolveSessionUserId(request);

    if (!userId) {
      return status(401, { message: 'Unauthorized' });
    }

    return { items: upcomingDriverTrips, total: upcomingDriverTrips.length };
  });
