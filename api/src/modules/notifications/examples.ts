import { getNotificationService } from './service';

export async function notifyDomainEvent(input: {
  eventKey: string;
  userIds: string[];
  dedupeKey?: string;
  variables?: Record<string, string | number | boolean | null | undefined>;
  payload?: Record<string, unknown>;
  actorUserId?: string;
}): Promise<void> {
  const notificationService = getNotificationService();

  await notificationService.triggerByUserIds({
    eventKey: input.eventKey,
    userIds: input.userIds,
    variables: input.variables,
    channels: ['in_app', 'push', 'email'],
    dedupeKey: input.dedupeKey,
    payload: input.payload,
    actorUserId: input.actorUserId,
  });
}
