import type { CurrentAdmin, ResourceOptions } from 'adminjs';

import type { RecordAdminAction } from '../actions';
import { createAdminAuditAfterHook } from '../audit';
import { allAdminRoles, hasAnyRole, managerRoles, type AdminRole } from './access';

export function readAccess() {
  return {
    list: {
      isAccessible: ({ currentAdmin }: { currentAdmin?: CurrentAdmin }) =>
        hasAnyRole(currentAdmin, allAdminRoles),
    },
    show: {
      isAccessible: ({ currentAdmin }: { currentAdmin?: CurrentAdmin }) =>
        hasAnyRole(currentAdmin, allAdminRoles),
    },
  };
}

export function hiddenCrud() {
  return {
    new: { isAccessible: false, isVisible: false },
    edit: { isAccessible: false, isVisible: false },
    delete: { isAccessible: false, isVisible: false },
    bulkDelete: { isAccessible: false, isVisible: false },
  };
}

export function managedCrud() {
  return {
    new: {
      isAccessible: ({ currentAdmin }: { currentAdmin?: CurrentAdmin }) =>
        hasAnyRole(currentAdmin, managerRoles),
      after: [createAdminAuditAfterHook('new')],
    },
    edit: {
      isAccessible: ({ currentAdmin }: { currentAdmin?: CurrentAdmin }) =>
        hasAnyRole(currentAdmin, managerRoles),
      after: [createAdminAuditAfterHook('edit')],
    },
    delete: {
      isAccessible: ({ currentAdmin }: { currentAdmin?: CurrentAdmin }) =>
        hasAnyRole(currentAdmin, managerRoles),
      after: [createAdminAuditAfterHook('delete')],
    },
    bulkDelete: {
      isAccessible: ({ currentAdmin }: { currentAdmin?: CurrentAdmin }) =>
        hasAnyRole(currentAdmin, managerRoles),
      after: [createAdminAuditAfterHook('bulkDelete')],
    },
  };
}

export function recordAction(
  action: RecordAdminAction,
  auditName: string,
  roles: AdminRole[] = managerRoles,
) {
  return {
    ...action,
    after: [createAdminAuditAfterHook(auditName)],
    isAccessible: ({ currentAdmin }: { currentAdmin?: CurrentAdmin }) =>
      hasAnyRole(currentAdmin, roles),
    isVisible: ({ currentAdmin }: { currentAdmin?: CurrentAdmin }) =>
      hasAnyRole(currentAdmin, roles),
  };
}

export function readOnlyResource(options: ResourceOptions): ResourceOptions {
  return {
    ...options,
    actions: {
      ...hiddenCrud(),
      ...readAccess(),
      ...(options.actions ?? {}),
    },
  };
}
