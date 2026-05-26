import { Elysia } from 'elysia';
import { and, desc, eq } from 'drizzle-orm';

import {
  driverDashboardResponseSchema,
  type DriverDashboardNextAction,
  type DriverDashboardResponse,
} from '@car/shared';

import { auth } from '../auth/better-auth';
import { driverDocuments, driverPreferences, userVerifications, users } from '../../db/schema';
import {
  resolveDemoAuthAccountByEmail,
  resolveDemoUserByEmail,
  resolveDemoUserById,
} from '../../fixtures/demo-data';
import { db } from '../../lib/db';
import {
  buildDriverBalanceFromCompletedTrips,
  buildDriverStatsFromTrips,
  getDriverDashboardSnapshot,
} from './trip-summary.service';

type SessionUser = {
  id: string;
  email: string | null;
};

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

async function getLatestDriverDocumentStatus(
  userId: string,
): Promise<'pending' | 'approved' | 'rejected' | 'requires_review' | 'expired' | null> {
  const rows = await db
    .select({ status: driverDocuments.status })
    .from(driverDocuments)
    .where(eq(driverDocuments.userId, userId))
    .orderBy(desc(driverDocuments.createdAt))
    .limit(1);

  return rows[0]?.status ?? null;
}

async function getLatestBackgroundCheckStatus(
  userId: string,
): Promise<'pending' | 'approved' | 'rejected' | 'requires_review' | 'expired' | null> {
  const rows = await db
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

  return rows[0]?.status ?? null;
}

async function buildDriverDashboard(sessionUser: SessionUser): Promise<DriverDashboardResponse> {
  const demoProfile = resolveDemoDriverProfile(sessionUser.email);
  const verification = await getUserVerificationSnapshot(sessionUser);
  const hasDemoDriverProfile = demoProfile?.role === 'driver' || demoProfile?.role === 'both';
  const hasDriverProfile =
    hasDemoDriverProfile || (await hasPersistedDriverPreferences(sessionUser.id));
  const identityComplete = isIdentityComplete(verification);
  const licenseComplete =
    verification.verificationLevel === 'driver_license_verified' &&
    verification.driverLicenseIssuerCountry === 'AR';
  const latestDriverDocumentStatus = await getLatestDriverDocumentStatus(sessionUser.id);
  const latestBackgroundCheckStatus = await getLatestBackgroundCheckStatus(sessionUser.id);
  const vehicleComplete = Boolean(demoProfile?.vehicle) && licenseComplete;
  const demoBackgroundCheckComplete =
    (demoProfile?.role === 'driver' || demoProfile?.role === 'both') &&
    verification.verificationLevel === 'driver_license_verified' &&
    verification.driverLicenseIssuerCountry === 'AR';
  const backgroundCheckComplete =
    latestBackgroundCheckStatus === 'approved' ||
    (latestBackgroundCheckStatus === null && demoBackgroundCheckComplete);
  const backgroundCheckPending =
    latestBackgroundCheckStatus === 'pending' || latestBackgroundCheckStatus === 'requires_review';
  const missingRequirements: DriverDashboardResponse['profile']['missingRequirements'] = [];

  if (!licenseComplete) {
    missingRequirements.push('driver_license');
  }

  if (!backgroundCheckComplete) {
    missingRequirements.push('background_check');
  }

  const vehiclePending =
    hasDriverProfile &&
    licenseComplete &&
    !vehicleComplete &&
    (latestDriverDocumentStatus === 'pending' || latestDriverDocumentStatus === 'requires_review');

  let nextAction: DriverDashboardNextAction = 'none';
  let statusLabel = 'Perfil conductor habilitado';
  let statusDescription = 'Ya podés publicar viajes y ver tu balance.';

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
      : 'Sube tus documentos, de esta forma hacemos que los viajes sean seguros.';
  } else if (!licenseComplete) {
    if (
      latestDriverDocumentStatus === 'pending' ||
      latestDriverDocumentStatus === 'requires_review'
    ) {
      nextAction = 'wait_for_review';
      statusLabel = 'Verificación pendiente';
      statusDescription = 'Para ser conductor necesitamos verificar más información.';
    } else {
      nextAction = 'start_license_verification';
      statusLabel = 'Verificación pendiente';
      statusDescription = 'Para ser conductor necesitamos verificar más información.';
    }
  } else if (!backgroundCheckComplete) {
    nextAction = backgroundCheckPending ? 'wait_for_review' : 'start_background_check';
    statusLabel = backgroundCheckPending ? 'Antecedentes pendientes' : 'Antecedentes pendientes';
    statusDescription = backgroundCheckPending
      ? 'Estamos revisando tus antecedentes.'
      : 'Sube tus documentos como conductor, así revisamos tus antecedentes antes de publicar.';
  } else if (!vehicleComplete) {
    nextAction = vehiclePending ? 'wait_for_review' : 'start_vehicle_onboarding';
    statusLabel = vehiclePending ? 'Vehículo pendiente' : 'Vehículo pendiente';
    statusDescription = vehiclePending
      ? 'Estamos revisando los datos de tu auto.'
      : 'Completá los datos del auto para que podamos revisarlos.';
  }

  const canCreateTrips = nextAction === 'none';
  const dashboardSnapshot = canCreateTrips
    ? await getDriverDashboardSnapshot(sessionUser.id)
    : { upcoming: [], completed: [] };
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
