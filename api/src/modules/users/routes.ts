import { Elysia, t } from 'elysia';

import { demoDriverPreferences, demoUsers, demoVerifications } from '../../fixtures/demo-data';
import { auth } from '../auth/better-auth';
import { getUserRatingSummary } from '../trips/reviews.service';

async function resolveSessionUserId(request: Request): Promise<string | null> {
  const session = await auth.api.getSession({ headers: request.headers });
  return session?.user.id ?? null;
}

const usersById = new Map(demoUsers.map((u) => [u.id, u]));
const driverPreferencesByUserId = new Map(demoDriverPreferences);

const luggageCapacityType = t.Object({
  small: t.Number({ minimum: 0, maximum: 20 }),
  medium: t.Number({ minimum: 0, maximum: 20 }),
  large: t.Number({ minimum: 0, maximum: 20 }),
});

function buildUserPayload(userId: string) {
  const user = usersById.get(userId);

  if (!user) {
    return null;
  }

  return {
    ...user,
    driverPreferences: driverPreferencesByUserId.get(user.id) ?? null,
  };
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export const usersRoutes = new Elysia({ prefix: '/users' })
  .get('/me', async ({ request, status }) => {
    const userId = await resolveSessionUserId(request);

    if (!userId) {
      return status(401, { message: 'Unauthorized' });
    }

    const user = buildUserPayload(userId) ?? buildUserPayload('user-cecilia');
    return { user };
  })
  .patch(
    '/me/driver-preferences',
    async ({ body, request, status }) => {
      const userId = await resolveSessionUserId(request);

      if (!userId) {
        return status(401, { message: 'Unauthorized' });
      }

      if (!usersById.has(userId)) {
        return status(404, { message: 'User not found' });
      }

      const driverPreferences = {
        defaultLuggageCapacity: body.defaultLuggageCapacity,
        updatedAt: new Date().toISOString(),
      };

      driverPreferencesByUserId.set(userId, driverPreferences);

      return { driverPreferences };
    },
    {
      body: t.Object({
        defaultLuggageCapacity: luggageCapacityType,
      }),
    },
  )
  .get(
    '/:id',
    async ({ params, status }) => {
      const user = buildUserPayload(params.id);

      if (!user) {
        return status(404, { message: 'User not found' });
      }

      return { user };
    },
    {
      params: t.Object({
        id: t.String({ minLength: 1 }),
      }),
    },
  )
  .get(
    '/:id/verifications',
    async ({ params, status }) => {
      const user = usersById.get(params.id);

      if (!user) {
        return status(404, { message: 'User not found' });
      }

      const verifications = demoVerifications.get(params.id) ?? [
        { label: 'Identidad validada', done: false },
        { label: 'Teléfono verificado', done: false },
        { label: 'Licencia de conducir', done: false },
        { label: 'Vehículo verificado', done: false },
        { label: 'Antecedentes penales', done: false },
      ];

      return { verifications };
    },
    {
      params: t.Object({
        id: t.String({ minLength: 1 }),
      }),
    },
  )
  .get(
    '/:id/rating-summary',
    async ({ params, status }) => {
      if (!isUuid(params.id)) {
        return status(404, { message: 'User not found' });
      }

      try {
        const summary = await getUserRatingSummary(params.id);
        return summary;
      } catch (error) {
        return status(500, {
          message: error instanceof Error ? error.message : 'Could not fetch rating summary',
        });
      }
    },
    {
      params: t.Object({
        id: t.String({ minLength: 1 }),
      }),
    },
  );
