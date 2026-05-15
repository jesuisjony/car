import { Elysia, t } from 'elysia';

import { demoUsers, demoVerifications } from '../../fixtures/demo-data';
import { auth } from '../auth/better-auth';

async function resolveSessionUserId(request: Request): Promise<string | null> {
  const session = await auth.api.getSession({ headers: request.headers });
  return session?.user.id ?? null;
}

const usersById = new Map(demoUsers.map((u) => [u.id, u]));

export const usersRoutes = new Elysia({ prefix: '/users' })
  .get('/me', async ({ request, status }) => {
    const userId = await resolveSessionUserId(request);

    if (!userId) {
      return status(401, { message: 'Unauthorized' });
    }

    const user = usersById.get(userId) ?? usersById.get('user-cecilia');
    return { user };
  })
  .get(
    '/:id',
    async ({ params, status }) => {
      const user = usersById.get(params.id);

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
  );
