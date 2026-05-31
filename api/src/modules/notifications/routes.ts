import { Elysia, t } from 'elysia';

import { getSessionUserFromRequest } from '../auth/session';
import { getNotificationService } from './service';

export const notificationsRoutes = new Elysia({ prefix: '/notifications' })
  .get(
    '/',
    async ({ query, request, status }) => {
      const user = await getSessionUserFromRequest(request);
      if (!user) {
        return status(401, { message: 'Unauthorized', code: 'UNAUTHORIZED' });
      }

      const limit = query.limit ? Number(query.limit) : 30;
      const service = getNotificationService();

      return service.listUserNotifications({
        userId: user.id,
        limit: Number.isNaN(limit) ? 30 : limit,
        before: query.before,
      });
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
      const user = await getSessionUserFromRequest(request);
      if (!user) {
        return status(401, { message: 'Unauthorized', code: 'UNAUTHORIZED' });
      }

      const service = getNotificationService();
      const result = await service.markAsRead({
        userId: user.id,
        notificationIds: body.notificationIds,
        markAll: body.markAll,
      });

      return {
        ok: true,
        ...result,
      };
    },
    {
      body: t.Object({
        notificationIds: t.Optional(t.Array(t.String({ format: 'uuid' }))),
        markAll: t.Optional(t.Boolean()),
      }),
    },
  )
  .get('/preferences', async ({ request, status }) => {
    const user = await getSessionUserFromRequest(request);
    if (!user) {
      return status(401, { message: 'Unauthorized', code: 'UNAUTHORIZED' });
    }

    const service = getNotificationService();

    return {
      items: await service.getUserPreferences(user.id),
    };
  })
  .post(
    '/preferences',
    async ({ body, request, status }) => {
      const user = await getSessionUserFromRequest(request);
      if (!user) {
        return status(401, { message: 'Unauthorized', code: 'UNAUTHORIZED' });
      }

      const service = getNotificationService();
      const items = await service.updateUserPreferences({
        userId: user.id,
        entries: body.entries,
      });

      return {
        ok: true,
        items,
      };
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
