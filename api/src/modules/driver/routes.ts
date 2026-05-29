import { Elysia } from 'elysia';
import { eq } from 'drizzle-orm';

import {
  driverDashboardResponseSchema,
  externalReputationImportRequestSchema,
  type DriverDashboardNextAction,
  type DriverDashboardResponse,
} from '@car/shared';

import { auth } from '../auth/better-auth';
import { driverPreferences, users } from '../../db/schema';
import {
  resolveDemoAuthAccountByEmail,
  resolveDemoUserByEmail,
  resolveDemoUserById,
} from '../../fixtures/demo-data';
import { db } from '../../lib/db';
import { env } from '../../config/env';
import {
  buildDriverBalanceFromCompletedTrips,
  buildDriverStatsFromTrips,
  getDriverDashboardSnapshot,
} from './trip-summary.service';
import {
  buildExternalReputationBanner,
  ExternalReputationImportError,
  getExternalReputationImportSummary,
  importExternalReputation,
} from './external-reputation.service';
import { getApiBooleanFeatureFlag } from '../../lib/analytics';

type SessionUser = {
  id: string;
  email: string | null;
};

const externalReputationImportAttempts = new Map<string, number>();

async function resolveSessionUser(request: Request): Promise<SessionUser | null> {
  const session = await auth.api.getSession({ headers: request.headers });

  if (!session?.user.id) {
    return null;
  }

  return {
    id: session.user.id,
    email: session.user.email ?? null,
  };
}

function resolveDemoDriverProfile(email: string | null | undefined) {
  if (!email) {
    return null;
  }

  const demoAuthAccount = resolveDemoAuthAccountByEmail(email);

  if (demoAuthAccount) {
    return resolveDemoUserById(demoAuthAccount.demoUserId);
  }

  return resolveDemoUserByEmail(email);
}

function isIdentityComplete(input: {
  verificationStatus: string;
  verificationLevel: string;
}): boolean {
  return (
    input.verificationStatus === 'dni_verified' ||
    input.verificationLevel === 'identity_verified' ||
    input.verificationLevel === 'driver_license_verified'
  );
}

function isVerificationPending(status: string): boolean {
  return status === 'dni_pending' || status === 'in_review' || status === 'resubmitted';
}

function getExternalReputationImportRateLimitKey(input: {
  userId: string;
  provider: string;
  externalEmail: string;
}): string {
  return `${input.userId}:${input.provider}:${input.externalEmail.trim().toLowerCase()}`;
}

function checkExternalReputationImportRateLimit(input: {
  userId: string;
  provider: string;
  externalEmail: string;
}): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
  const cooldownMs = env.EXTERNAL_REPUTATION_IMPORT_COOLDOWN_SECONDS * 1000;

  if (cooldownMs <= 0) {
    return { allowed: true };
  }

  const key = getExternalReputationImportRateLimitKey(input);
  const now = Date.now();
  const lastAttemptAt = externalReputationImportAttempts.get(key);

  if (lastAttemptAt && now - lastAttemptAt < cooldownMs) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((cooldownMs - (now - lastAttemptAt)) / 1000),
    };
  }

  externalReputationImportAttempts.set(key, now);

  for (const [attemptKey, attemptedAt] of externalReputationImportAttempts) {
    if (now - attemptedAt > cooldownMs) {
      externalReputationImportAttempts.delete(attemptKey);
    }
  }

  return { allowed: true };
}

function buildLockedBalance(input: {
  currency?: string;
  subtitle: string;
}): DriverDashboardResponse['balance'] {
  return {
    isLocked: true,
    displayValue: `${input.currency ?? 'ARS'} ****`,
    currency: input.currency ?? 'ARS',
    amount: null,
    subtitle: input.subtitle,
  };
}

async function getUserVerificationSnapshot(sessionUser: SessionUser): Promise<{
  verificationStatus: string;
  verificationLevel: string;
  driverLicenseIssuerCountry: string | null;
}> {
  const userRows = await db
    .select({
      verificationStatus: users.verificationStatus,
      verificationLevel: users.verificationLevel,
      driverLicenseIssuerCountry: users.driverLicenseIssuerCountry,
    })
    .from(users)
    .where(eq(users.id, sessionUser.id))
    .limit(1);

  const demoAccount = sessionUser.email ? resolveDemoAuthAccountByEmail(sessionUser.email) : null;

  return {
    verificationStatus:
      userRows[0]?.verificationStatus ?? demoAccount?.verificationStatus ?? 'unverified',
    verificationLevel:
      userRows[0]?.verificationLevel ?? demoAccount?.verificationLevel ?? 'unverified',
    driverLicenseIssuerCountry:
      userRows[0]?.driverLicenseIssuerCountry ?? demoAccount?.driverLicenseIssuerCountry ?? null,
  };
}

async function hasPersistedDriverPreferences(userId: string): Promise<boolean> {
  const rows = await db
    .select({ id: driverPreferences.id })
    .from(driverPreferences)
    .where(eq(driverPreferences.userId, userId))
    .limit(1);

  return Boolean(rows[0]);
}

async function buildDriverDashboard(sessionUser: SessionUser): Promise<DriverDashboardResponse> {
  const demoProfile = resolveDemoDriverProfile(sessionUser.email);
  const verification = await getUserVerificationSnapshot(sessionUser);
  const hasDemoDriverProfile = demoProfile?.role === 'driver' || demoProfile?.role === 'both';
  const hasDriverProfile =
    hasDemoDriverProfile || (await hasPersistedDriverPreferences(sessionUser.id));
  const identityComplete = isIdentityComplete(verification);
  const missingRequirements: DriverDashboardResponse['profile']['missingRequirements'] = [];

  if (!identityComplete) {
    missingRequirements.push('identity');
  }

  let nextAction: DriverDashboardNextAction = 'none';
  let statusLabel = 'Perfil conductor habilitado';
  let statusDescription =
    'Ya podés publicar viajes. Licencia, vehículo y antecedentes se pueden completar después.';

  if (!hasDriverProfile) {
    nextAction = 'create_driver_profile';
    statusLabel = 'Perfil de conductor';
    statusDescription = 'Verificá tu perfil como conductor para habilitar balance.';
  } else if (!identityComplete) {
    nextAction = isVerificationPending(verification.verificationStatus)
      ? 'wait_for_review'
      : 'start_identity_verification';
    statusLabel = isVerificationPending(verification.verificationStatus)
      ? 'Verificación pendiente'
      : 'Verificá tu identidad';
    statusDescription = isVerificationPending(verification.verificationStatus)
      ? 'Estamos revisando tu identidad. Te avisamos cuando termine.'
      : 'Validá tu identidad para publicar y pedir viajes con más confianza.';
  }

  // Current policy: identity is the only hard verification requirement for publishing trips.
  const canCreateTrips = nextAction === 'none';
  const externalReputationImportEnabled = await getApiBooleanFeatureFlag(
    'externalReputationImport',
    sessionUser.id,
  );
  const dashboardSnapshot = canCreateTrips
    ? await getDriverDashboardSnapshot(sessionUser.id)
    : { upcoming: [], completed: [] };
  const externalReputationImport = await buildExternalReputationBanner({
    userId: sessionUser.id,
    enabled: externalReputationImportEnabled,
    canCreateTrips,
  });
  const balance = canCreateTrips
    ? buildDriverBalanceFromCompletedTrips(dashboardSnapshot.completed)
    : buildLockedBalance({
        subtitle: hasDriverProfile
          ? statusDescription
          : 'Verificá tu perfil como conductor para habilitar balance.',
      });
  const stats = canCreateTrips ? buildDriverStatsFromTrips(dashboardSnapshot.completed) : null;

  return driverDashboardResponseSchema.parse({
    profile: {
      hasDriverProfile,
      canCreateTrips,
      nextAction,
      missingRequirements,
      statusLabel,
      statusDescription,
    },
    balance,
    stats,
    trips: {
      upcoming: dashboardSnapshot.upcoming,
      completed: dashboardSnapshot.completed,
    },
    externalReputationImport,
  });
}

export const driverRoutes = new Elysia({ prefix: '/driver' })
  .get('/dashboard', async ({ request, status }) => {
    const sessionUser = await resolveSessionUser(request);

    if (!sessionUser) {
      return status(401, { message: 'Unauthorized' });
    }

    return await buildDriverDashboard(sessionUser);
  })
  .get('/external-reputation/:provider', async ({ params, request, status }) => {
    const sessionUser = await resolveSessionUser(request);

    if (!sessionUser) {
      return status(401, { message: 'Unauthorized' });
    }

    const parsed = externalReputationImportRequestSchema
      .pick({ provider: true })
      .safeParse({ provider: params.provider });

    if (!parsed.success) {
      return status(400, { message: 'Unsupported provider' });
    }

    return {
      summary: await getExternalReputationImportSummary(sessionUser.id, parsed.data.provider),
    };
  })
  .post('/external-reputation/import', async ({ body, request, status }) => {
    const sessionUser = await resolveSessionUser(request);

    if (!sessionUser) {
      return status(401, { message: 'Unauthorized' });
    }

    const parsed = externalReputationImportRequestSchema.safeParse(body);

    if (!parsed.success) {
      return status(400, { message: 'Invalid external reputation import request' });
    }

    const enabled = await getApiBooleanFeatureFlag('externalReputationImport', sessionUser.id);
    const rateLimit = checkExternalReputationImportRateLimit({
      userId: sessionUser.id,
      provider: parsed.data.provider,
      externalEmail: parsed.data.externalEmail,
    });

    if (!rateLimit.allowed) {
      return status(429, {
        message: 'Please wait before retrying this external reputation import',
        code: 'EXTERNAL_REPUTATION_RATE_LIMITED',
        retryAfterSeconds: rateLimit.retryAfterSeconds,
      });
    }

    try {
      return {
        summary: await importExternalReputation({
          userId: sessionUser.id,
          provider: parsed.data.provider,
          externalEmail: parsed.data.externalEmail,
          enabled,
        }),
      };
    } catch (error) {
      if (error instanceof ExternalReputationImportError) {
        return status(error.statusCode, { message: error.message, code: error.code });
      }

      throw error;
    }
  })
  .get('/stats', async ({ request, status }) => {
    const sessionUser = await resolveSessionUser(request);

    if (!sessionUser) {
      return status(401, { message: 'Unauthorized' });
    }

    const snapshot = await getDriverDashboardSnapshot(sessionUser.id);
    return { stats: buildDriverStatsFromTrips(snapshot.completed) };
  })
  .get('/upcoming', async ({ request, status }) => {
    const sessionUser = await resolveSessionUser(request);

    if (!sessionUser) {
      return status(401, { message: 'Unauthorized' });
    }

    const items = (await getDriverDashboardSnapshot(sessionUser.id)).upcoming;
    return { items, total: items.length };
  })
  .get('/completed', async ({ request, status }) => {
    const sessionUser = await resolveSessionUser(request);

    if (!sessionUser) {
      return status(401, { message: 'Unauthorized' });
    }

    const items = (await getDriverDashboardSnapshot(sessionUser.id)).completed;
    return { items, total: items.length };
  });
