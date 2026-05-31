import type { CurrentAdmin } from 'adminjs';

export type AdminRole = 'superadmin' | 'admin' | 'moderator';

export const allAdminRoles: AdminRole[] = ['superadmin', 'admin', 'moderator'];
export const managerRoles: AdminRole[] = ['superadmin', 'admin'];
export const superadminRoles: AdminRole[] = ['superadmin'];

export const userRoleValues = [
  { value: 'superadmin', label: 'Superadmin' },
  { value: 'admin', label: 'Admin' },
  { value: 'moderator', label: 'Moderator' },
];

export const verificationStatusValues = [
  { value: 'unverified', label: 'Unverified' },
  { value: 'email_verified', label: 'Email verified' },
  { value: 'phone_verified', label: 'Phone verified' },
  { value: 'dni_pending', label: 'DNI pending' },
  { value: 'dni_verified', label: 'DNI verified' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'in_review', label: 'In review' },
  { value: 'expired', label: 'Expired' },
  { value: 'abandoned', label: 'Abandoned' },
  { value: 'resubmitted', label: 'Resubmitted' },
];

export const verificationLevelValues = [
  { value: 'unverified', label: 'Unverified' },
  { value: 'identity_verified', label: 'Identity verified' },
  { value: 'driver_license_verified', label: 'Driver license verified' },
];

export function hasAnyRole(currentAdmin: CurrentAdmin | undefined, roles: AdminRole[]): boolean {
  const currentRoles = Array.isArray(currentAdmin?.roles) ? currentAdmin.roles : [];
  return roles.some((role) => currentRoles.includes(role));
}
