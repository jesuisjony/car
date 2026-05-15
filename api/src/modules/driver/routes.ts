import { Elysia } from 'elysia';

import { auth } from '../auth/better-auth';
import { demoDriverStats, demoDriverUpcoming } from '../../fixtures/demo-data';

async function resolveSessionUserId(request: Request): Promise<string | null> {
  const session = await auth.api.getSession({ headers: request.headers });
  return session?.user.id ?? null;
}

export const driverRoutes = new Elysia({ prefix: '/driver' })
  .get('/stats', async ({ request, status }) => {
    const userId = await resolveSessionUserId(request);

    if (!userId) {
      return status(401, { message: 'Unauthorized' });
    }

    return { stats: demoDriverStats };
  })
  .get('/upcoming', async ({ request, status }) => {
    const userId = await resolveSessionUserId(request);

    if (!userId) {
      return status(401, { message: 'Unauthorized' });
    }

    return { items: demoDriverUpcoming, total: demoDriverUpcoming.length };
  });
