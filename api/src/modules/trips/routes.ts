import { Elysia, t } from 'elysia';

import { auth } from '../auth/better-auth';
import { demoUpcomingTrips, demoHistoryTrips, demoActiveTrip } from '../../fixtures/demo-data';

async function resolveSessionUserId(request: Request): Promise<string | null> {
  const session = await auth.api.getSession({ headers: request.headers });
  return session?.user.id ?? null;
}

const allTrips = [...demoUpcomingTrips, ...demoHistoryTrips, demoActiveTrip];

export const tripsRoutes = new Elysia({ prefix: '/trips' })
  .get('/upcoming', async ({ request, status }) => {
    const userId = await resolveSessionUserId(request);

    if (!userId) {
      return status(401, { message: 'Unauthorized' });
    }

    return { items: demoUpcomingTrips, total: demoUpcomingTrips.length };
  })
  .get('/history', async ({ request, status }) => {
    const userId = await resolveSessionUserId(request);

    if (!userId) {
      return status(401, { message: 'Unauthorized' });
    }

    return { items: demoHistoryTrips, total: demoHistoryTrips.length };
  })
  .get('/active', async ({ request, status }) => {
    const userId = await resolveSessionUserId(request);

    if (!userId) {
      return status(401, { message: 'Unauthorized' });
    }

    return { trip: demoActiveTrip };
  })
  .get(
    '/:id',
    async ({ params, status }) => {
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
