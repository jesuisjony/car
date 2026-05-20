import { Elysia, t } from 'elysia';

import {
  adminDecryptMessageRequestSchema,
  chatHistoryQuerySchema,
  chatSendMessageSchema,
  chatUploadTicketRequestSchema,
} from '@car/shared';

import { captureApiEvent, captureApiException } from '../../lib/analytics';
import { auth } from '../auth/better-auth';
import { broadcastBookingChatEvent } from '../ws/register';
import {
  ChatServiceError,
  createChatMessage,
  createChatMessageInThread,
  decryptMessageForAdmin,
  exportBookingChatForLegal,
  issueBookingAttachmentUploadTicket,
  listChatMessages,
  listChatMessagesForThread,
  listChatThreadsForUser,
} from './service';

async function resolveSessionUserId(request: Request): Promise<string | null> {
  const session = await auth.api.getSession({ headers: request.headers });
  return session?.user.id ?? null;
}

function toHttpError(status: (code: number, value: unknown) => unknown, error: unknown): unknown {
  if (error instanceof ChatServiceError) {
    return status(error.statusCode, {
      message: error.message,
      code: error.code,
    });
  }

  return status(500, {
    message: error instanceof Error ? error.message : 'Unexpected chat error',
    code: 'CHAT_UNKNOWN_ERROR',
  });
}

export const chatRoutes = new Elysia({ prefix: '/chat' })
  .get('/threads', async ({ request, status }) => {
    const userId = await resolveSessionUserId(request);

    if (!userId) {
      return status(401, { message: 'Unauthorized' });
    }

    try {
      return await listChatThreadsForUser(userId);
    } catch (error) {
      captureApiException(error, userId, {
        route: '/chat/threads',
      });
      return toHttpError(status, error);
    }
  })
  .get(
    '/threads/:threadId/messages',
    async ({ params, query, request, status }) => {
      const userId = await resolveSessionUserId(request);

      if (!userId) {
        return status(401, { message: 'Unauthorized' });
      }

      try {
        const parsedQuery = chatHistoryQuerySchema.parse({
          limit: query.limit ? Number(query.limit) : 30,
          before: query.before,
        });

        return await listChatMessagesForThread({
          threadId: params.threadId,
          actorUserId: userId,
          limit: parsedQuery.limit,
          before: parsedQuery.before,
        });
      } catch (error) {
        captureApiException(error, userId, {
          route: '/chat/threads/:threadId/messages',
          threadId: params.threadId,
        });
        return toHttpError(status, error);
      }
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
      const userId = await resolveSessionUserId(request);

      if (!userId) {
        return status(401, { message: 'Unauthorized' });
      }

      try {
        const payload = chatSendMessageSchema.parse(body);
        const message = await createChatMessageInThread({
          threadId: params.threadId,
          actorUserId: userId,
          payload,
        });

        broadcastBookingChatEvent(message.bookingId, {
          event: 'chat:message',
          item: message,
        });

        captureApiEvent({
          distinctId: userId,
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
      } catch (error) {
        captureApiException(error, userId, {
          route: '/chat/threads/:threadId/messages',
          threadId: params.threadId,
        });
        return toHttpError(status, error);
      }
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
      const userId = await resolveSessionUserId(request);

      if (!userId) {
        return status(401, { message: 'Unauthorized' });
      }

      try {
        const payload = chatSendMessageSchema.parse(body);
        const message = await createChatMessage({
          bookingId: params.bookingId,
          actorUserId: userId,
          payload,
        });

        broadcastBookingChatEvent(params.bookingId, {
          event: 'chat:message',
          item: message,
        });

        captureApiEvent({
          distinctId: userId,
          event: 'chat message sent',
          properties: {
            bookingId: params.bookingId,
            messageType: message.messageType,
          },
        });

        return {
          item: message,
        };
      } catch (error) {
        captureApiException(error, userId, {
          route: '/chat/bookings/:bookingId/messages',
          bookingId: params.bookingId,
        });
        return toHttpError(status, error);
      }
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
      const userId = await resolveSessionUserId(request);

      if (!userId) {
        return status(401, { message: 'Unauthorized' });
      }

      try {
        const parsedQuery = chatHistoryQuerySchema.parse({
          limit: query.limit ? Number(query.limit) : 30,
          before: query.before,
        });

        const response = await listChatMessages({
          bookingId: params.bookingId,
          actorUserId: userId,
          limit: parsedQuery.limit,
          before: parsedQuery.before,
        });

        return response;
      } catch (error) {
        captureApiException(error, userId, {
          route: '/chat/bookings/:bookingId/messages',
          bookingId: params.bookingId,
        });
        return toHttpError(status, error);
      }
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
      const userId = await resolveSessionUserId(request);

      if (!userId) {
        return status(401, { message: 'Unauthorized' });
      }

      try {
        const payload = chatUploadTicketRequestSchema.parse(body);

        const ticket = await issueBookingAttachmentUploadTicket({
          bookingId: params.bookingId,
          actorUserId: userId,
          payload,
        });

        return ticket;
      } catch (error) {
        captureApiException(error, userId, {
          route: '/chat/bookings/:bookingId/attachments/upload-ticket',
          bookingId: params.bookingId,
        });
        return toHttpError(status, error);
      }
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
      const userId = await resolveSessionUserId(request);

      if (!userId) {
        return status(401, { message: 'Unauthorized' });
      }

      try {
        const payload = adminDecryptMessageRequestSchema.parse(body);
        const item = await decryptMessageForAdmin({
          actorUserId: userId,
          messageId: params.messageId,
          reason: payload.reason,
        });

        captureApiEvent({
          distinctId: userId,
          event: 'chat message decrypted by admin',
          properties: {
            messageId: params.messageId,
          },
        });

        return {
          item,
        };
      } catch (error) {
        captureApiException(error, userId, {
          route: '/chat/admin/messages/:messageId/decrypt',
          messageId: params.messageId,
        });
        return toHttpError(status, error);
      }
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
      const userId = await resolveSessionUserId(request);

      if (!userId) {
        return status(401, { message: 'Unauthorized' });
      }

      try {
        const payload = adminDecryptMessageRequestSchema.parse(body);
        const exportPayload = await exportBookingChatForLegal({
          actorUserId: userId,
          bookingId: params.bookingId,
          reason: payload.reason,
        });

        captureApiEvent({
          distinctId: userId,
          event: 'chat legal export generated',
          properties: {
            bookingId: params.bookingId,
            messageCount: exportPayload.messages.length,
          },
        });

        return exportPayload;
      } catch (error) {
        captureApiException(error, userId, {
          route: '/chat/admin/bookings/:bookingId/export',
          bookingId: params.bookingId,
        });
        return toHttpError(status, error);
      }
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
