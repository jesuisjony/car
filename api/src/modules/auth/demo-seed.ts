import { and, eq } from 'drizzle-orm';

import { env } from '../../config/env';
import {
  demoAuthAccounts,
  resolveDemoUserById,
  type DemoAuthAccount,
} from '../../fixtures/demo-data';
import { accounts, userRoles, users, userVerifications } from '../../db/schema';
import { db } from '../../lib/db';
import { encryptedPiiUpdate } from '../../lib/pii';
import { auth } from './better-auth';

type SeededAuthUser = {
  id: string;
  email: string;
};

let demoAuthSeedPromise: Promise<void> | null = null;

async function findUserByEmail(email: string): Promise<SeededAuthUser | null> {
  const existing = await db
    .select({
      id: users.id,
      email: users.email,
    })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  return existing[0] ?? null;
}

async function hasCredentialAccount(userId: string): Promise<boolean> {
  const existing = await db
    .select({ id: accounts.id })
    .from(accounts)
    .where(and(eq(accounts.userId, userId), eq(accounts.providerId, 'credential')))
    .limit(1);

  return existing.length > 0;
}

async function hasApprovedDemoBackgroundCheck(userId: string): Promise<boolean> {
  const existing = await db
    .select({ id: userVerifications.id })
    .from(userVerifications)
    .where(
      and(
        eq(userVerifications.userId, userId),
        eq(userVerifications.purpose, 'driver_background_check'),
        eq(userVerifications.status, 'approved'),
      ),
    )
    .limit(1);

  return existing.length > 0;
}

async function provisionDemoAuthAccount(
  account: DemoAuthAccount,
  name: string,
): Promise<SeededAuthUser> {
  const authContext = await auth.$context;
  let user = await findUserByEmail(account.email);

  if (!user) {
    const createdUser = await db
      .insert(users)
      .values({
        fullName: name,
        email: account.email.toLowerCase(),
        emailVerified: false,
      })
      .onConflictDoNothing({ target: users.email })
      .returning({
        id: users.id,
        email: users.email,
      });

    user = createdUser[0] ?? (await findUserByEmail(account.email));
  }

  if (!user) {
    throw new Error(`Could not create demo auth user record for ${account.email}`);
  }

  if (!(await hasCredentialAccount(user.id))) {
    const passwordHash = await authContext.password.hash(account.password);

    await db
      .insert(accounts)
      .values({
        userId: user.id,
        providerId: 'credential',
        accountId: user.id,
        password: passwordHash,
      })
      .onConflictDoNothing({ target: [accounts.providerId, accounts.accountId] });

    if (!(await hasCredentialAccount(user.id))) {
      throw new Error(`Could not create credential account for ${account.email}`);
    }
  }

  return user;
}

async function ensureDemoAuthAccount(account: DemoAuthAccount): Promise<void> {
  const demoUser = resolveDemoUserById(account.demoUserId);

  if (!demoUser) {
    throw new Error(`Demo user ${account.demoUserId} is not defined`);
  }

  let user = await findUserByEmail(account.email);

  if (!user) {
    user = await provisionDemoAuthAccount(account, demoUser.name);
  } else if (!(await hasCredentialAccount(user.id))) {
    user = await provisionDemoAuthAccount(account, demoUser.name);
  }

  if (!user) {
    throw new Error(`Could not seed demo auth account for ${account.email}`);
  }

  const driverLicenseVerifiedAt =
    account.verificationLevel === 'driver_license_verified' ? new Date() : null;

  await db
    .update(users)
    .set({
      fullName: demoUser.name,
      emailVerified: account.emailVerified,
      phoneNumber: account.phoneNumber,
      ...encryptedPiiUpdate({ phoneNumber: account.phoneNumber }),
      phoneNumberVerified: account.phoneNumberVerified,
      verificationStatus: account.verificationStatus,
      verificationLevel: account.verificationLevel,
      countryCode: account.countryCode,
      declaredHasArgentineLicense: account.declaredHasArgentineLicense,
      driverLicenseIssuerCountry: account.driverLicenseIssuerCountry,
      driverLicenseVerifiedAt,
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id));

  // Seed admin roles for demo admin accounts
  const roleMap: Record<string, 'superadmin' | 'moderator'> = {
    superadmin: 'superadmin',
    moderator: 'moderator',
  };
  const role = roleMap[account.key];

  if (role) {
    await db
      .insert(userRoles)
      .values({
        userId: user.id,
        role,
        grantedByUserId: null,
      })
      .onConflictDoNothing({
        target: [userRoles.userId, userRoles.role],
      });
  }

  if (
    account.driverBackgroundCheckStatus === 'approved' &&
    !(await hasApprovedDemoBackgroundCheck(user.id))
  ) {
    await db.insert(userVerifications).values({
      userId: user.id,
      provider: 'manual',
      purpose: 'driver_background_check',
      targetLevel: account.verificationLevel,
      achievedLevel: account.verificationLevel,
      status: 'approved',
      countryCode: account.countryCode,
      metadata: {
        source: 'demo_auth_seed',
        demoAccountKey: account.key,
      },
      reviewedAt: new Date(),
      updatedAt: new Date(),
    });
  }
}

export async function ensureDemoAuthUsersSeeded(): Promise<void> {
  if (env.NODE_ENV !== 'development') {
    return;
  }

  if (!demoAuthSeedPromise) {
    demoAuthSeedPromise = (async () => {
      for (const account of demoAuthAccounts) {
        await ensureDemoAuthAccount(account);
      }
    })().catch((error) => {
      demoAuthSeedPromise = null;
      throw error;
    });
  }

  await demoAuthSeedPromise;
}
