import type { ActionContext, ActionRequest, ActionResponse, After, CurrentAdmin } from 'adminjs';

import { adminAuditLogs } from '../../db/schema';
import { db } from '../../lib/db';

type AdminAuditRole = 'superadmin' | 'admin' | 'moderator';

function resolveActorRole(currentAdmin?: CurrentAdmin): AdminAuditRole | undefined {
  const roles = Array.isArray(currentAdmin?.roles) ? currentAdmin.roles : [];
  const role = roles.find((value): value is AdminAuditRole =>
    ['superadmin', 'admin', 'moderator'].includes(String(value)),
  );

  return role;
}

function extractRecordIds(response: ActionResponse): string[] {
  if ('record' in response && response.record?.id) {
    return [String(response.record.id)];
  }

  if ('records' in response && Array.isArray(response.records)) {
    return response.records
      .map((record) => record?.id)
      .filter((value): value is string => typeof value === 'string' && value.length > 0);
  }

  return [];
}

function resolveTargetUserId(
  resourceId: string,
  response: ActionResponse,
  request: ActionRequest,
): string | undefined {
  if (resourceId === 'users') {
    return extractRecordIds(response)[0];
  }

  if (resourceId === 'userRoles') {
    if (typeof request.payload?.user_id === 'string') {
      return request.payload.user_id;
    }

    if ('record' in response && typeof response.record?.params?.user_id === 'string') {
      return response.record.params.user_id;
    }
  }

  if (resourceId === 'sessions' && 'record' in response) {
    const userId = response.record?.params?.user_id;

    if (typeof userId === 'string') {
      return userId;
    }
  }

  return undefined;
}

export async function writeAdminAuditLog(input: {
  currentAdmin?: CurrentAdmin;
  resourceType: string;
  resourceId?: string;
  targetUserId?: string;
  action: string;
  reason?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  if (!input.currentAdmin?.email) {
    return;
  }

  await db.insert(adminAuditLogs).values({
    actorUserId: typeof input.currentAdmin.id === 'string' ? input.currentAdmin.id : undefined,
    actorRole: resolveActorRole(input.currentAdmin),
    targetUserId: input.targetUserId,
    resourceType: input.resourceType,
    resourceId: input.resourceId,
    action: input.action,
    reason: input.reason,
    metadata: input.metadata ?? {},
  });
}

export function createAdminAuditAfterHook<T extends ActionResponse>(action: string): After<T> {
  return async (response: T, request: ActionRequest, context: ActionContext): Promise<T> => {
    if (request.method !== 'post') {
      return response;
    }

    const recordIds = extractRecordIds(response);
    const resourceId = context.resource.id();

    await writeAdminAuditLog({
      currentAdmin: context.currentAdmin,
      resourceType: resourceId,
      resourceId: recordIds[0],
      targetUserId: resolveTargetUserId(resourceId, response, request),
      action,
      reason:
        typeof request.payload?.reason === 'string' && request.payload.reason.trim().length > 0
          ? request.payload.reason.trim()
          : undefined,
      metadata: {
        actionName: context.action.name,
        changedFields: Object.keys(request.payload ?? {}),
        recordIds,
      },
    });

    return response;
  };
}
