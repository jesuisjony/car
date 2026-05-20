import { Elysia, t } from 'elysia';
import { eq } from 'drizzle-orm';

import {
  demoDriverPreferences,
  demoUsers,
  demoVerifications,
  resolveDemoAuthAccountByEmail,
  resolveDemoUserByEmail,
  resolveDemoUserById,
} from '../../fixtures/demo-data';
import { users } from '../../db/schema';
import { db } from '../../lib/db';
import { auth } from '../auth/better-auth';
import { getUserRatingSummary } from '../trips/reviews.service';

type SessionUser = {
  id: string;
  email: string | null;
};

async function resolveSessionUser(request: Request): Promise<SessionUser | null> {
  const session = await auth.api.getSession({ headers: request.headers });

  if (!session?.user?.id) {
    return null;
  }

  return {
    id: session.user.id,
    email: session.user.email ?? null,
  };
}

const usersById = new Map(demoUsers.map((u) => [u.id, u]));
const driverPreferencesByUserId = new Map(demoDriverPreferences);

type VerificationItem = {
  label: string;
  done: boolean;
};

const luggageCapacityType = t.Object({
  small: t.Number({ minimum: 0, maximum: 20 }),
  medium: t.Number({ minimum: 0, maximum: 20 }),
  large: t.Number({ minimum: 0, maximum: 20 }),
});

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function resolveDemoProfileByEmail(email: string | null | undefined) {
  if (!email) {
    return null;
  }

  const demoAuthAccount = resolveDemoAuthAccountByEmail(email);

  if (demoAuthAccount) {
    return resolveDemoUserById(demoAuthAccount.demoUserId);
  }

  return resolveDemoUserByEmail(email);
}

function resolveDriverPreferencesKey(userId: string, email: string | null | undefined): string {
  if (usersById.has(userId)) {
    return userId;
  }

  return resolveDemoProfileByEmail(email)?.id ?? userId;
}

async function resolveUserEmail(userId: string): Promise<string | null> {
  if (!isUuid(userId)) {
    return null;
  }

  const existing = await db
    .select({ email: users.email })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return existing[0]?.email ?? null;
}

async function buildUserPayload(input: { userId: string; email?: string | null }) {
  const resolvedEmail = input.email ?? (await resolveUserEmail(input.userId));
  const demoUser = usersById.get(input.userId) ?? resolveDemoProfileByEmail(resolvedEmail);

  if (!demoUser) {
    return null;
  }

  const driverPreferencesKey = resolveDriverPreferencesKey(input.userId, resolvedEmail);

  return {
    ...demoUser,
    id: input.userId,
    email: resolvedEmail ?? demoUser.email,
    driverPreferences: driverPreferencesByUserId.get(driverPreferencesKey) ?? null,
  };
}

function buildFallbackVerificationItems(input: {
  user: {
    phone?: string | null;
    vehicle?: unknown;
  };
  email?: string | null;
}): VerificationItem[] {
  const demoAuthAccount = input.email ? resolveDemoAuthAccountByEmail(input.email) : null;
  const identityDone =
    demoAuthAccount?.verificationStatus === 'dni_verified' ||
    demoAuthAccount?.verificationLevel === 'identity_verified' ||
    demoAuthAccount?.verificationLevel === 'driver_license_verified';
  const phoneDone = demoAuthAccount?.phoneNumberVerified ?? Boolean(input.user.phone);
  const driverLicenseDone = demoAuthAccount?.verificationLevel === 'driver_license_verified';

  return [
    { label: 'Identidad validada', done: identityDone },
    { label: 'Teléfono verificado', done: phoneDone },
    { label: 'Licencia de conducir', done: driverLicenseDone },
    { label: 'Vehículo verificado', done: Boolean(input.user.vehicle) && driverLicenseDone },
    { label: 'Antecedentes penales', done: driverLicenseDone },
  ];
}

export const usersRoutes = new Elysia({ prefix: '/users' })
  .get('/me', async ({ request, status }) => {
    const sessionUser = await resolveSessionUser(request);

    if (!sessionUser) {
      return status(401, { message: 'Unauthorized' });
    }

    const user = await buildUserPayload({
      userId: sessionUser.id,
      email: sessionUser.email,
    });

    if (!user) {
      return status(404, { message: 'User not found' });
    }

    return { user };
  })
  .patch(
    '/me/driver-preferences',
    async ({ body, request, status }) => {
      const sessionUser = await resolveSessionUser(request);

      if (!sessionUser) {
        return status(401, { message: 'Unauthorized' });
      }

      const driverPreferencesKey = resolveDriverPreferencesKey(sessionUser.id, sessionUser.email);

      const driverPreferences = {
        defaultLuggageCapacity: body.defaultLuggageCapacity,
        updatedAt: new Date().toISOString(),
      };

      driverPreferencesByUserId.set(driverPreferencesKey, driverPreferences);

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
      const user = await buildUserPayload({ userId: params.id });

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
      const resolvedEmail = await resolveUserEmail(params.id);
      const user = usersById.get(params.id) ?? resolveDemoProfileByEmail(resolvedEmail);

      if (!user) {
        return status(404, { message: 'User not found' });
      }

      const verifications = demoVerifications.get(user.id);

      return {
        verifications:
          verifications ?? buildFallbackVerificationItems({ user, email: resolvedEmail }),
      };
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
