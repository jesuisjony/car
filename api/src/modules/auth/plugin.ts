import { Elysia } from 'elysia';

import { auth } from './better-auth';

export const betterAuthPlugin = new Elysia({ name: 'better-auth' }).mount(auth.handler).macro({
  auth: {
    async resolve({ status, request: { headers } }) {
      const session = await auth.api.getSession({ headers });

      if (!session) {
        return status(401, { message: 'Unauthorized', code: 'UNAUTHORIZED' });
      }

      return {
        user: session.user,
        session: session.session,
      };
    },
  },
});

export function createProtectedRoutes(options?: { prefix?: string; name?: string }) {
  return new Elysia(options).use(betterAuthPlugin);
}
