import { Elysia, t } from 'elysia';

import {
  adminDecryptMessageRequestSchema,
  chatHistoryQuerySchema,
  chatSendMessageSchema,
  chatUploadTicketRequestSchema,
} from '@car/shared';

import { captureApiEvent } from '../../lib/analytics';
import { getSessionUserFromRequest } from '../auth/session';
import { broadcastBookingChatEvent } from '../ws/register';
import {
  createChatMessage,
  createChatMessageInThread,
  decryptMessageForAdmin,
  exportBookingChatForLegal,
  issueBookingAttachmentUploadTicket,
  listChatMessages,
  listChatMessagesForThread,
  listChatThreadsForUser,
} from './service';

export const chatRoutes = new Elysia({ prefix: '/chat' })
  .get('/threads', async ({ request, status }) => {
    const user = await getSessionUserFromRequest(request);
    if (!user) {
      return status(401, { message: 'Unauthorized', code: 'UNAUTHORIZED' });
    }

    return listChatThreadsForUser(user.id);
  })
  .get(
    '/threads/:threadId/messages',
    async ({ params, query, request, status }) => {
      const user = await getSessionUserFromRequest(request);
      if (!user) {
        return status(401, { message: 'Unauthorized', code: 'UNAUTHORIZED' });
      }

      const parsedQuery = chatHistoryQuerySchema.parse({
        limit: query.limit ? Number(query.limit) : 30,
        before: query.before,
      });

      return listChatMessagesForThread({
        threadId: params.threadId,
        actorUserId: user.id,
        limit: parsedQuery.limit,
        before: parsedQuery.before,
      });
    },
    {
      params: t.Object({
        threadId: t.String({ format: 'uuid' }),
      }),
      query: t.Object({
        limit: t.Optional(t.String()),
        before: t.Optional(t.String()),
      }),
    },
  )
  .post(
    '/threads/:threadId/messages',
    async ({ body, params, request, status }) => {
      const user = await getSessionUserFromRequest(request);
      if (!user) {
        return status(401, { message: 'Unauthorized', code: 'UNAUTHORIZED' });
      }

      const payload = chatSendMessageSchema.parse(body);
      const message = await createChatMessageInThread({
        threadId: params.threadId,
        actorUserId: user.id,
        payload,
      });

      broadcastBookingChatEvent(message.bookingId, {
        event: 'chat:message',
        item: message,
      });

      captureApiEvent({
        distinctId: user.id,
        event: 'chat message sent',
        properties: {
          bookingId: message.bookingId,
          messageType: message.messageType,
        },
      });

      return {
        item: {
          ...message,
          threadId: params.threadId,
          fromMe: true,
        },
      };
    },
    {
      params: t.Object({
        threadId: t.String({ format: 'uuid' }),
      }),
      body: t.Object({
        clientMessageId: t.String({ format: 'uuid' }),
        messageType: t.Union([t.Literal('text'), t.Literal('image')]),
        text: t.Optional(t.String({ minLength: 1, maxLength: 4000 })),
        attachment: t.Optional(
          t.Object({
            objectKey: t.String({ minLength: 1 }),
            mimeType: t.Union([
              t.Literal('image/jpeg'),
              t.Literal('image/png'),
              t.Literal('image/webp'),
            ]),
            sizeBytes: t.Number({ minimum: 1, maximum: 5 * 1024 * 1024 }),
            sha256: t.String({ minLength: 64, maxLength: 64 }),
          }),
        ),
      }),
    },
  )
  .post(
    '/bookings/:bookingId/messages',
    async ({ body, params, request, status }) => {
      const user = await getSessionUserFromRequest(request);
      if (!user) {
        return status(401, { message: 'Unauthorized', code: 'UNAUTHORIZED' });
      }

      const payload = chatSendMessageSchema.parse(body);
      const message = await createChatMessage({
        bookingId: params.bookingId,
        actorUserId: user.id,
        payload,
      });

      broadcastBookingChatEvent(params.bookingId, {
        event: 'chat:message',
        item: message,
      });

      captureApiEvent({
        distinctId: user.id,
        event: 'chat message sent',
        properties: {
          bookingId: params.bookingId,
          messageType: message.messageType,
        },
      });

      return {
        item: message,
      };
    },
    {
      params: t.Object({
        bookingId: t.String({ format: 'uuid' }),
      }),
      body: t.Object({
        clientMessageId: t.String({ format: 'uuid' }),
        messageType: t.Union([t.Literal('text'), t.Literal('image')]),
        text: t.Optional(t.String({ minLength: 1, maxLength: 4000 })),
        attachment: t.Optional(
          t.Object({
            objectKey: t.String({ minLength: 1 }),
            mimeType: t.Union([
              t.Literal('image/jpeg'),
              t.Literal('image/png'),
              t.Literal('image/webp'),
            ]),
            sizeBytes: t.Number({ minimum: 1, maximum: 5 * 1024 * 1024 }),
            sha256: t.String({ minLength: 64, maxLength: 64 }),
          }),
        ),
      }),
    },
  )
  .get(
    '/bookings/:bookingId/messages',
    async ({ params, query, request, status }) => {
      const user = await getSessionUserFromRequest(request);
      if (!user) {
        return status(401, { message: 'Unauthorized', code: 'UNAUTHORIZED' });
      }

      const parsedQuery = chatHistoryQuerySchema.parse({
        limit: query.limit ? Number(query.limit) : 30,
        before: query.before,
      });

      return listChatMessages({
        bookingId: params.bookingId,
        actorUserId: user.id,
        limit: parsedQuery.limit,
        before: parsedQuery.before,
      });
    },
    {
      params: t.Object({
        bookingId: t.String({ format: 'uuid' }),
      }),
      query: t.Object({
        limit: t.Optional(t.String()),
        before: t.Optional(t.String()),
      }),
    },
  )
  .post(
    '/bookings/:bookingId/attachments/upload-ticket',
    async ({ body, params, request, status }) => {
      const user = await getSessionUserFromRequest(request);
      if (!user) {
        return status(401, { message: 'Unauthorized', code: 'UNAUTHORIZED' });
      }

      const payload = chatUploadTicketRequestSchema.parse(body);

      return issueBookingAttachmentUploadTicket({
        bookingId: params.bookingId,
        actorUserId: user.id,
        payload,
      });
    },
    {
      params: t.Object({
        bookingId: t.String({ format: 'uuid' }),
      }),
      body: t.Object({
        mimeType: t.Union([
          t.Literal('image/jpeg'),
          t.Literal('image/png'),
          t.Literal('image/webp'),
        ]),
        sizeBytes: t.Number({ minimum: 1, maximum: 5 * 1024 * 1024 }),
        sha256: t.String({ minLength: 64, maxLength: 64 }),
        fileName: t.Optional(t.String({ minLength: 1, maxLength: 255 })),
      }),
    },
  )
  .post(
    '/admin/messages/:messageId/decrypt',
    async ({ body, params, request, status }) => {
      const user = await getSessionUserFromRequest(request);
      if (!user) {
        return status(401, { message: 'Unauthorized', code: 'UNAUTHORIZED' });
      }

      const payload = adminDecryptMessageRequestSchema.parse(body);
      const item = await decryptMessageForAdmin({
        actorUserId: user.id,
        messageId: params.messageId,
        reason: payload.reason,
      });

      captureApiEvent({
        distinctId: user.id,
        event: 'chat message decrypted by admin',
        properties: {
          messageId: params.messageId,
        },
      });

      return {
        item,
      };
    },
    {
      params: t.Object({
        messageId: t.String({ format: 'uuid' }),
      }),
      body: t.Object({
        reason: t.String({ minLength: 5, maxLength: 500 }),
      }),
    },
  )
  .post(
    '/admin/bookings/:bookingId/export',
    async ({ body, params, request, status }) => {
      const user = await getSessionUserFromRequest(request);
      if (!user) {
        return status(401, { message: 'Unauthorized', code: 'UNAUTHORIZED' });
      }

      const payload = adminDecryptMessageRequestSchema.parse(body);
      const exportPayload = await exportBookingChatForLegal({
        actorUserId: user.id,
        bookingId: params.bookingId,
        reason: payload.reason,
      });

      captureApiEvent({
        distinctId: user.id,
        event: 'chat legal export generated',
        properties: {
          bookingId: params.bookingId,
          messageCount: exportPayload.messages.length,
        },
      });

      return exportPayload;
    },
    {
      params: t.Object({
        bookingId: t.String({ format: 'uuid' }),
      }),
      body: t.Object({
        reason: t.String({ minLength: 5, maxLength: 500 }),
      }),
    },
  );
