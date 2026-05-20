import { and, eq, inArray } from 'drizzle-orm';

import { userRoles } from '../../db/schema';
import { db } from '../../lib/db';
import { auth } from '../auth/better-auth';

const supportedAdminRoles = ['superadmin', 'admin', 'moderator'] as const;

export type AdminRole = (typeof supportedAdminRoles)[number];

export type AdminUser = {
  id: string;
  email: string;
  fullName: string;
  roles: AdminRole[];
};

export class AdminAccessError extends Error {
  constructor(
    readonly statusCode: number,
    message: string,
  ) {
    super(message);
  }
}

function normalizeAdminRootPath(pathname: string): string {
  if (!pathname.startsWith('/')) {
    return `/${pathname}`;
  }

  return pathname === '/' ? '/admin' : pathname;
}

function parseAllowedRoles(rawValue: string): AdminRole[] {
  const roles = rawValue
    .split(',')
    .map((value) => value.trim())
    .filter((value): value is AdminRole => supportedAdminRoles.includes(value as AdminRole));

  return roles.length > 0 ? roles : ['admin'];
}

export function getAdminRootPath(rawValue: string): string {
  return normalizeAdminRootPath(rawValue);
}

export function getAllowedAdminRoles(rawValue: string): AdminRole[] {
  return parseAllowedRoles(rawValue);
}

export async function resolveAdminUser(input: {
  headers: Headers;
  allowedRoles: AdminRole[];
}): Promise<AdminUser> {
  const session = await auth.api.getSession({ headers: input.headers });

  if (!session?.user?.id || !session.user.email) {
    throw new AdminAccessError(401, 'Unauthorized');
  }

  const roleRows = await db
    .select({ role: userRoles.role })
    .from(userRoles)
    .where(and(eq(userRoles.userId, session.user.id), inArray(userRoles.role, input.allowedRoles)));

  const roles = roleRows.map((row) => row.role);

  if (roles.length === 0) {
    throw new AdminAccessError(403, 'Admin role is required');
  }

  return {
    id: session.user.id,
    email: session.user.email,
    fullName: session.user.name,
    roles,
  };
}
