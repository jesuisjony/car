import { Elysia, t } from 'elysia';
import { and, count, desc, eq } from 'drizzle-orm';

import {
  demoDriverPreferences,
  demoUsers,
  demoVerifications,
  resolveDemoAuthAccountByEmail,
  resolveDemoUserByEmail,
  resolveDemoUserById,
} from '../../fixtures/demo-data';
import {
  driverDocuments,
  driverPreferences as driverPreferencesTable,
  tripParticipants,
  users,
} from '../../db/schema';
import { db } from '../../lib/db';
import { auth } from '../auth/better-auth';
import { getLatestUserReviews, getUserRatingSummary } from '../trips/reviews.service';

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

function getInitials(name: string): string {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return initials || 'U';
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

async function getPersistedDriverPreferences(userId: string) {
  const rows = await db
    .select({
      small: driverPreferencesTable.defaultLuggageSmallCount,
      medium: driverPreferencesTable.defaultLuggageMediumCount,
      large: driverPreferencesTable.defaultLuggageLargeCount,
      updatedAt: driverPreferencesTable.updatedAt,
    })
    .from(driverPreferencesTable)
    .where(eq(driverPreferencesTable.userId, userId))
    .limit(1);

  const preferences = rows[0];

  if (!preferences) {
    return null;
  }

  return {
    defaultLuggageCapacity: {
      small: preferences.small,
      medium: preferences.medium,
      large: preferences.large,
    },
    updatedAt: preferences.updatedAt.toISOString(),
  };
}

async function getCompletedTripCount(userId: string): Promise<number> {
  const rows = await db
    .select({ value: count() })
    .from(tripParticipants)
    .where(and(eq(tripParticipants.userId, userId), eq(tripParticipants.status, 'completed')));

  return Number(rows[0]?.value ?? 0);
}

async function getCompletedRoleCount(
  userId: string,
  role: 'driver' | 'passenger',
): Promise<number> {
  const rows = await db
    .select({ value: count() })
    .from(tripParticipants)
    .where(
      and(
        eq(tripParticipants.userId, userId),
        eq(tripParticipants.role, role),
        eq(tripParticipants.status, 'completed'),
      ),
    );

  return Number(rows[0]?.value ?? 0);
}

async function buildPersistedUserPayload(userId: string) {
  const rows = await db
    .select({
      id: users.id,
      fullName: users.fullName,
      email: users.email,
      emailVerified: users.emailVerified,
      phoneNumber: users.phoneNumber,
      bio: users.bio,
      declaredHasArgentineLicense: users.declaredHasArgentineLicense,
      verificationLevel: users.verificationLevel,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  const user = rows[0];

  if (!user) {
    return null;
  }

  const [preferences, tripCount, driverTripCount, passengerTripCount, ratingSummary] =
    await Promise.all([
      getPersistedDriverPreferences(userId),
      getCompletedTripCount(userId),
      getCompletedRoleCount(userId, 'driver'),
      getCompletedRoleCount(userId, 'passenger'),
      getUserRatingSummary(userId),
    ]);

  const hasDriverProfile =
    Boolean(preferences) ||
    user.declaredHasArgentineLicense ||
    user.verificationLevel === 'driver_license_verified' ||
    driverTripCount > 0;
  const role =
    hasDriverProfile && passengerTripCount > 0 ? 'both' : hasDriverProfile ? 'driver' : 'passenger';

  return {
    id: user.id,
    name: user.fullName,
    email: user.email,
    emailVerified: user.emailVerified,
    phone: user.phoneNumber,
    initials: getInitials(user.fullName),
    location: null,
    rating: ratingSummary.overall.averageScore,
    tripCount,
    bio: user.bio,
    role,
    vehicle: null,
    driverPreferences: preferences,
  };
}

async function buildUserPayload(input: { userId: string; email?: string | null }) {
  if (isUuid(input.userId)) {
    const persistedUser = await buildPersistedUserPayload(input.userId);

    if (persistedUser) {
      return persistedUser;
    }
  }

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
    emailVerified: true,
    driverPreferences: driverPreferencesByUserId.get(driverPreferencesKey) ?? null,
  };
}

function buildFallbackVerificationItems(input: {
  user: {
    phone?: string | null;
    phoneNumber?: string | null;
    phoneNumberVerified?: boolean;
    verificationStatus?: string;
    verificationLevel?: string;
    vehicle?: unknown;
  };
  email?: string | null;
}): VerificationItem[] {
  const demoAuthAccount = input.email ? resolveDemoAuthAccountByEmail(input.email) : null;
  const identityDone =
    input.user.verificationStatus === 'dni_verified' ||
    input.user.verificationLevel === 'identity_verified' ||
    input.user.verificationLevel === 'driver_license_verified' ||
    demoAuthAccount?.verificationStatus === 'dni_verified' ||
    demoAuthAccount?.verificationLevel === 'identity_verified' ||
    demoAuthAccount?.verificationLevel === 'driver_license_verified';
  const phoneDone =
    input.user.phoneNumberVerified ??
    demoAuthAccount?.phoneNumberVerified ??
    Boolean(input.user.phoneNumber ?? input.user.phone);
  const driverLicenseDone =
    input.user.verificationLevel === 'driver_license_verified' ||
    demoAuthAccount?.verificationLevel === 'driver_license_verified';

  return [
    { label: 'Identidad validada', done: identityDone },
    { label: 'Teléfono verificado', done: phoneDone },
    { label: 'Licencia de conducir', done: driverLicenseDone },
    { label: 'Vehículo verificado', done: Boolean(input.user.vehicle) && driverLicenseDone },
    { label: 'Antecedentes penales', done: driverLicenseDone },
  ];
}

async function buildPersistedVerificationItems(userId: string): Promise<VerificationItem[] | null> {
  const rows = await db
    .select({
      phoneNumber: users.phoneNumber,
      phoneNumberVerified: users.phoneNumberVerified,
      verificationStatus: users.verificationStatus,
      verificationLevel: users.verificationLevel,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  const user = rows[0];

  if (!user) {
    return null;
  }

  const latestDriverDocument = await db
    .select({ status: driverDocuments.status })
    .from(driverDocuments)
    .where(eq(driverDocuments.userId, userId))
    .orderBy(desc(driverDocuments.createdAt))
    .limit(1);
  const latestDriverDocumentStatus = latestDriverDocument[0]?.status ?? null;
  const driverLicenseDone =
    user.verificationLevel === 'driver_license_verified' ||
    latestDriverDocumentStatus === 'approved';
  const identityDone =
    user.verificationStatus === 'dni_verified' ||
    user.verificationLevel === 'identity_verified' ||
    user.verificationLevel === 'driver_license_verified';

  return [
    { label: 'Identidad validada', done: identityDone },
    { label: 'Teléfono verificado', done: user.phoneNumberVerified },
    { label: 'Licencia de conducir', done: driverLicenseDone },
    { label: 'Vehículo verificado', done: false },
    { label: 'Antecedentes penales', done: false },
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

      const savedDriverPreferences = {
        defaultLuggageCapacity: body.defaultLuggageCapacity,
        updatedAt: new Date().toISOString(),
      };

      if (isUuid(sessionUser.id)) {
        const now = new Date();

        await db
          .insert(driverPreferencesTable)
          .values({
            userId: sessionUser.id,
            defaultLuggageSmallCount: body.defaultLuggageCapacity.small,
            defaultLuggageMediumCount: body.defaultLuggageCapacity.medium,
            defaultLuggageLargeCount: body.defaultLuggageCapacity.large,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: driverPreferencesTable.userId,
            set: {
              defaultLuggageSmallCount: body.defaultLuggageCapacity.small,
              defaultLuggageMediumCount: body.defaultLuggageCapacity.medium,
              defaultLuggageLargeCount: body.defaultLuggageCapacity.large,
              updatedAt: now,
            },
          });
      } else {
        driverPreferencesByUserId.set(driverPreferencesKey, savedDriverPreferences);
      }

      return { driverPreferences: savedDriverPreferences };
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
      if (isUuid(params.id)) {
        const verifications = await buildPersistedVerificationItems(params.id);

        if (!verifications) {
          return status(404, { message: 'User not found' });
        }

        return { verifications };
      }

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
    '/:id/reviews',
    async ({ params, query, status }) => {
      if (!isUuid(params.id)) {
        return { reviews: [] };
      }

      const existingUser = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, params.id))
        .limit(1);

      if (!existingUser[0]) {
        return status(404, { message: 'User not found' });
      }

      const reviews = await getLatestUserReviews(params.id, query.limit);
      return { reviews };
    },
    {
      params: t.Object({
        id: t.String({ minLength: 1 }),
      }),
      query: t.Object({
        limit: t.Optional(t.Number({ minimum: 1, maximum: 20, default: 3 })),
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
