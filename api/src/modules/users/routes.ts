import { Elysia, t } from 'elysia';
import { and, desc, eq, sql } from 'drizzle-orm';
import type { UserRatingSummary } from '@car/shared';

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
  userVerifications,
  users,
} from '../../db/schema';
import { db } from '../../lib/db';
import { auth } from '../auth/better-auth';
import { getLatestUserReviews, getUserRatingSummary } from '../trips/reviews.service';
import { getExternalDriverTripCount } from '../driver/external-reputation.service';

type SessionUser = {
  id: string;
  email: string | null;
  emailVerified: boolean;
  phoneNumber: string | null;
  phoneNumberVerified: boolean;
};

async function resolveSessionUser(request: Request): Promise<SessionUser | null> {
  const session = await auth.api.getSession({ headers: request.headers });

  if (!session?.user?.id) {
    return null;
  }

  return {
    id: session.user.id,
    email: session.user.email ?? null,
    emailVerified: Boolean(session.user.emailVerified),
    phoneNumber: session.user.phoneNumber ?? null,
    phoneNumberVerified: Boolean(session.user.phoneNumberVerified),
  };
}

const usersById = new Map(demoUsers.map((u) => [u.id, u]));
const driverPreferencesByUserId = new Map(demoDriverPreferences);

type VerificationItem = {
  key: 'identity' | 'phone' | 'driver_license' | 'vehicle' | 'background_check';
  i18nKey: string;
  label: string;
  done: boolean;
};

type UserPayload = NonNullable<Awaited<ReturnType<typeof buildUserPayload>>>;

const luggageCapacityType = t.Object({
  small: t.Number({ minimum: 0, maximum: 20 }),
  medium: t.Number({ minimum: 0, maximum: 20 }),
  large: t.Number({ minimum: 0, maximum: 20 }),
});

const tripPreferencesType = t.Object({
  smoking: t.Boolean(),
  children: t.Boolean(),
  pets: t.Boolean(),
});

function buildVerificationItem(input: {
  key: VerificationItem['key'];
  label: string;
  done: boolean;
}): VerificationItem {
  const i18nKeyByKey: Record<VerificationItem['key'], string> = {
    identity: 'verification.items.identityValidated',
    phone: 'verification.items.phoneVerified',
    driver_license: 'verification.items.driverLicense',
    vehicle: 'verification.items.vehicleVerified',
    background_check: 'verification.items.backgroundCheck',
  };

  return {
    key: input.key,
    i18nKey: i18nKeyByKey[input.key],
    label: input.label,
    done: input.done,
  };
}

function normalizeVerificationItems(
  items: Array<{ label: string; done: boolean }>,
): VerificationItem[] {
  const knownLabels: Record<string, Pick<VerificationItem, 'key' | 'i18nKey'>> = {
    'Identidad validada': {
      key: 'identity',
      i18nKey: 'verification.items.identityValidated',
    },
    'Teléfono verificado': {
      key: 'phone',
      i18nKey: 'verification.items.phoneVerified',
    },
    'Licencia de conducir': {
      key: 'driver_license',
      i18nKey: 'verification.items.driverLicense',
    },
    'Vehículo verificado': {
      key: 'vehicle',
      i18nKey: 'verification.items.vehicleVerified',
    },
    'Antecedentes penales': {
      key: 'background_check',
      i18nKey: 'verification.items.backgroundCheck',
    },
  };

  return items.map((item) => ({
    key: knownLabels[item.label]?.key ?? 'identity',
    i18nKey: knownLabels[item.label]?.i18nKey ?? 'verification.items.identityValidated',
    label: item.label,
    done: item.done,
  }));
}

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
      smoking: driverPreferencesTable.defaultSmokingAllowed,
      children: driverPreferencesTable.defaultChildrenAllowed,
      pets: driverPreferencesTable.defaultPetsAllowed,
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
    defaultTripPreferences: {
      smoking: preferences.smoking,
      children: preferences.children,
      pets: preferences.pets,
    },
    updatedAt: preferences.updatedAt.toISOString(),
  };
}

async function getCompletedTripRoleCounts(userId: string): Promise<{
  tripCount: number;
  driverTripCount: number;
  passengerTripCount: number;
}> {
  const rows = await db
    .select({
      tripCount: sql<number>`COUNT(*)::int`,
      driverTripCount: sql<number>`COUNT(*) FILTER (WHERE ${tripParticipants.role} = 'driver')::int`,
      passengerTripCount: sql<number>`COUNT(*) FILTER (WHERE ${tripParticipants.role} = 'passenger')::int`,
    })
    .from(tripParticipants)
    .where(and(eq(tripParticipants.userId, userId), eq(tripParticipants.status, 'completed')));

  const externalDriverTripCount = await getExternalDriverTripCount(userId);

  const internalTripCount = Number(rows[0]?.tripCount ?? 0);
  const driverTripCount = Number(rows[0]?.driverTripCount ?? 0) + externalDriverTripCount;

  return {
    tripCount: internalTripCount + externalDriverTripCount,
    driverTripCount,
    passengerTripCount: Number(rows[0]?.passengerTripCount ?? 0),
  };
}

async function buildPersistedUserPayloadData(
  userId: string,
  fallback?: {
    email?: string | null;
    emailVerified?: boolean;
    phoneNumber?: string | null;
    phoneNumberVerified?: boolean;
  },
) {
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
      preferredLanguage: users.preferredLanguage,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  const user = rows[0];

  if (!user) {
    return null;
  }

  const [preferences, completedTripCounts, ratingSummary] = await Promise.all([
    getPersistedDriverPreferences(userId),
    getCompletedTripRoleCounts(userId),
    getUserRatingSummary(userId),
  ]);
  const { tripCount, driverTripCount, passengerTripCount } = completedTripCounts;

  const hasDriverProfile =
    Boolean(preferences) ||
    user.declaredHasArgentineLicense ||
    user.verificationLevel === 'driver_license_verified' ||
    driverTripCount > 0;
  const role =
    hasDriverProfile && passengerTripCount > 0 ? 'both' : hasDriverProfile ? 'driver' : 'passenger';

  return {
    user: {
      id: user.id,
      name: user.fullName,
      email: user.email || fallback?.email || '',
      emailVerified: user.emailVerified || Boolean(fallback?.emailVerified),
      phone: user.phoneNumber ?? fallback?.phoneNumber ?? null,
      initials: getInitials(user.fullName),
      location: null,
      rating: ratingSummary.overall.averageScore,
      tripCount,
      bio: user.bio,
      preferredLanguage: user.preferredLanguage ?? 'es-AR',
      role,
      vehicle: null,
      driverPreferences: preferences,
    },
    ratingSummary,
  };
}

async function buildUserPayloadData(input: {
  userId: string;
  email?: string | null;
  emailVerified?: boolean;
  phoneNumber?: string | null;
  phoneNumberVerified?: boolean;
}) {
  if (isUuid(input.userId)) {
    const persistedUser = await buildPersistedUserPayloadData(input.userId, input);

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
    user: {
      ...demoUser,
      id: input.userId,
      email: resolvedEmail ?? demoUser.email,
      emailVerified: true,
      preferredLanguage: 'es-AR',
      driverPreferences: driverPreferencesByUserId.get(driverPreferencesKey) ?? null,
    },
    ratingSummary: null,
  };
}

async function buildUserPayload(input: { userId: string; email?: string | null }) {
  const payloadData = await buildUserPayloadData(input);

  return payloadData?.user ?? null;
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
    buildVerificationItem({ key: 'identity', label: 'Identidad validada', done: identityDone }),
    buildVerificationItem({ key: 'phone', label: 'Teléfono verificado', done: phoneDone }),
    buildVerificationItem({
      key: 'driver_license',
      label: 'Licencia de conducir',
      done: driverLicenseDone,
    }),
    buildVerificationItem({
      key: 'vehicle',
      label: 'Vehículo verificado',
      done: Boolean(input.user.vehicle) && driverLicenseDone,
    }),
    buildVerificationItem({
      key: 'background_check',
      label: 'Antecedentes penales',
      done: driverLicenseDone,
    }),
  ];
}

async function buildPersistedVerificationItems(
  userId: string,
  fallback?: {
    phoneNumber?: string | null;
    phoneNumberVerified?: boolean;
  },
): Promise<VerificationItem[] | null> {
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
  const latestBackgroundCheck = await db
    .select({ status: userVerifications.status })
    .from(userVerifications)
    .where(
      and(
        eq(userVerifications.userId, userId),
        eq(userVerifications.purpose, 'driver_background_check'),
      ),
    )
    .orderBy(desc(userVerifications.createdAt))
    .limit(1);
  const latestDriverDocumentStatus = latestDriverDocument[0]?.status ?? null;
  const driverLicenseDone =
    user.verificationLevel === 'driver_license_verified' ||
    latestDriverDocumentStatus === 'approved';
  const backgroundCheckDone = latestBackgroundCheck[0]?.status === 'approved';
  const identityDone =
    user.verificationStatus === 'dni_verified' ||
    user.verificationLevel === 'identity_verified' ||
    user.verificationLevel === 'driver_license_verified';

  return [
    buildVerificationItem({ key: 'identity', label: 'Identidad validada', done: identityDone }),
    buildVerificationItem({
      key: 'phone',
      label: 'Teléfono verificado',
      done:
        user.phoneNumberVerified ||
        Boolean(fallback?.phoneNumberVerified) ||
        Boolean(fallback?.phoneNumber),
    }),
    buildVerificationItem({
      key: 'driver_license',
      label: 'Licencia de conducir',
      done: driverLicenseDone,
    }),
    buildVerificationItem({ key: 'vehicle', label: 'Vehículo verificado', done: false }),
    buildVerificationItem({
      key: 'background_check',
      label: 'Antecedentes penales',
      done: backgroundCheckDone,
    }),
  ];
}

async function buildVerificationItemsForUserPayload(
  user: UserPayload,
  sessionUser: Pick<SessionUser, 'email' | 'phoneNumber' | 'phoneNumberVerified'> | null,
): Promise<VerificationItem[]> {
  if (isUuid(user.id)) {
    const persistedVerifications = await buildPersistedVerificationItems(user.id, {
      phoneNumber: sessionUser?.phoneNumber,
      phoneNumberVerified: sessionUser?.phoneNumberVerified,
    });

    if (persistedVerifications) {
      return persistedVerifications;
    }
  }

  const resolvedEmail = sessionUser?.email ?? user.email;
  const demoUser = usersById.get(user.id) ?? resolveDemoProfileByEmail(resolvedEmail) ?? user;
  const verifications = usersById.has(demoUser.id) ? demoVerifications.get(demoUser.id) : null;

  return verifications
    ? normalizeVerificationItems(verifications)
    : buildFallbackVerificationItems({ user: demoUser, email: resolvedEmail });
}

async function buildUserProfileDetails(
  user: UserPayload,
  sessionUser: Pick<SessionUser, 'email' | 'phoneNumber' | 'phoneNumberVerified'> | null,
  reviewLimit = 3,
  existingRatingSummary: UserRatingSummary | null = null,
) {
  const emptyRatingSummary = {
    userId: user.id,
    overall: {
      averageScore: 0,
      ratingsCount: 0,
      commentsCount: 0,
    },
    byRole: [],
  };

  const [verifications, ratingSummary, reviews] = await Promise.all([
    buildVerificationItemsForUserPayload(user, sessionUser),
    existingRatingSummary
      ? Promise.resolve(existingRatingSummary)
      : isUuid(user.id)
        ? getUserRatingSummary(user.id)
        : Promise.resolve(emptyRatingSummary),
    isUuid(user.id) ? getLatestUserReviews(user.id, reviewLimit) : Promise.resolve([]),
  ]);

  return {
    verifications,
    ratingSummary,
    reviews,
  };
}

export const usersRoutes = new Elysia({ prefix: '/users' })
  .get('/me', async ({ request, status }) => {
    const sessionUser = await resolveSessionUser(request);

    if (!sessionUser) {
      return status(401, { message: 'Unauthorized' });
    }

    const payloadData = await buildUserPayloadData({
      userId: sessionUser.id,
      email: sessionUser.email,
      emailVerified: sessionUser.emailVerified,
      phoneNumber: sessionUser.phoneNumber,
      phoneNumberVerified: sessionUser.phoneNumberVerified,
    });

    if (!payloadData) {
      return status(404, { message: 'User not found' });
    }

    const details = await buildUserProfileDetails(
      payloadData.user,
      sessionUser,
      3,
      payloadData.ratingSummary,
    );

    return { user: payloadData.user, ...details };
  })
  .patch(
    '/me/driver-preferences',
    async ({ body, request, status }) => {
      const sessionUser = await resolveSessionUser(request);

      if (!sessionUser) {
        return status(401, { message: 'Unauthorized' });
      }

      const driverPreferencesKey = resolveDriverPreferencesKey(sessionUser.id, sessionUser.email);
      const existingDriverPreferences = isUuid(sessionUser.id)
        ? await getPersistedDriverPreferences(sessionUser.id)
        : (driverPreferencesByUserId.get(driverPreferencesKey) ?? null);
      const defaultTripPreferences = body.defaultTripPreferences ??
        existingDriverPreferences?.defaultTripPreferences ?? {
          smoking: true,
          children: true,
          pets: true,
        };

      const savedDriverPreferences = {
        defaultLuggageCapacity: body.defaultLuggageCapacity,
        defaultTripPreferences,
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
            defaultSmokingAllowed: defaultTripPreferences.smoking,
            defaultChildrenAllowed: defaultTripPreferences.children,
            defaultPetsAllowed: defaultTripPreferences.pets,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: driverPreferencesTable.userId,
            set: {
              defaultLuggageSmallCount: body.defaultLuggageCapacity.small,
              defaultLuggageMediumCount: body.defaultLuggageCapacity.medium,
              defaultLuggageLargeCount: body.defaultLuggageCapacity.large,
              defaultSmokingAllowed: defaultTripPreferences.smoking,
              defaultChildrenAllowed: defaultTripPreferences.children,
              defaultPetsAllowed: defaultTripPreferences.pets,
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
        defaultTripPreferences: t.Optional(tripPreferencesType),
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
        verifications: verifications
          ? normalizeVerificationItems(verifications)
          : buildFallbackVerificationItems({ user, email: resolvedEmail }),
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
