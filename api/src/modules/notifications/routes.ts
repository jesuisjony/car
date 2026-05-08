import { Elysia, t } from 'elysia';

import { auth } from '../auth/better-auth';
import { getNotificationService, NotificationServiceError } from './service';

async function resolveSessionUserId(request: Request): Promise<string | null> {
  const session = await auth.api.getSession({ headers: request.headers });
  return session?.user.id ?? null;
}

function toHttpError(status: (code: number, value: unknown) => unknown, error: unknown): unknown {
  if (error instanceof NotificationServiceError) {
    if (error.code === 'NOTIFICATION_EVENT_NOT_FOUND') {
      return status(404, {
        message: error.message,
        code: error.code,
      });
    }

    if (
      error.code === 'NOTIFICATION_INVALID_INPUT' ||
      error.code === 'NOTIFICATION_INVALID_PREFERENCE'
    ) {
      return status(400, {
        message: error.message,
        code: error.code,
      });
    }
  }

  return status(500, {
    message: error instanceof Error ? error.message : 'Unexpected notifications error',
    code: 'NOTIFICATIONS_UNKNOWN_ERROR',
  });
}

export const notificationsRoutes = new Elysia({ prefix: '/notifications' })
  .get(
    '/',
    async ({ query, request, status }) => {
      const userId = await resolveSessionUserId(request);
      if (!userId) {
        return status(401, { message: 'Unauthorized' });
      }

      const limit = query.limit ? Number(query.limit) : 30;
      const service = getNotificationService();

      try {
        return await service.listUserNotifications({
          userId,
          limit: Number.isNaN(limit) ? 30 : limit,
          before: query.before,
        });
      } catch (error) {
        return toHttpError(status, error);
      }
    },
    {
      query: t.Object({
        limit: t.Optional(t.String()),
        before: t.Optional(t.String()),
      }),
    },
  )
  .post(
    '/mark-as-read',
    async ({ body, request, status }) => {
      const userId = await resolveSessionUserId(request);
      if (!userId) {
        return status(401, { message: 'Unauthorized' });
      }

      const service = getNotificationService();

      try {
        const result = await service.markAsRead({
          userId,
          notificationIds: body.notificationIds,
          markAll: body.markAll,
        });

        return {
          ok: true,
          ...result,
        };
      } catch (error) {
        return toHttpError(status, error);
      }
    },
    {
      body: t.Object({
        notificationIds: t.Optional(t.Array(t.String({ format: 'uuid' }))),
        markAll: t.Optional(t.Boolean()),
      }),
    },
  )
  .get('/preferences', async ({ request, status }) => {
    const userId = await resolveSessionUserId(request);
    if (!userId) {
      return status(401, { message: 'Unauthorized' });
    }

    const service = getNotificationService();

    try {
      return {
        items: await service.getUserPreferences(userId),
      };
    } catch (error) {
      return toHttpError(status, error);
    }
  })
  .post(
    '/preferences',
    async ({ body, request, status }) => {
      const userId = await resolveSessionUserId(request);
      if (!userId) {
        return status(401, { message: 'Unauthorized' });
      }

      const service = getNotificationService();

      try {
        const items = await service.updateUserPreferences({
          userId,
          entries: body.entries,
        });

        return {
          ok: true,
          items,
        };
      } catch (error) {
        return toHttpError(status, error);
      }
    },
    {
      body: t.Object({
        entries: t.Array(
          t.Object({
            eventKey: t.String({ minLength: 1, maxLength: 160 }),
            channel: t.Union([t.Literal('in_app'), t.Literal('push'), t.Literal('email')]),
            enabled: t.Boolean(),
          }),
        ),
      }),
    },
  );
