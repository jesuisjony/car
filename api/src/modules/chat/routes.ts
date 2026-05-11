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
  decryptMessageForAdmin,
  exportBookingChatForLegal,
  issueBookingAttachmentUploadTicket,
  listChatMessages,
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

const mockThreads = [
  {
    id: 'thread-1',
    participantId: 'user-cecilia',
    participantName: 'Cecilia Greirson',
    participantInitials: 'CG',
    lastMessage: '¿Nos encontramos en la puerta principal?',
    lastMessageTime: '10:30',
    unread: true,
    tripId: 'trip-401',
  },
  {
    id: 'thread-2',
    participantId: 'user-manuel',
    participantName: 'Manuel Belgrano',
    participantInitials: 'MB',
    lastMessage: 'Perfecto, te espero ahí.',
    lastMessageTime: 'Ayer',
    unread: false,
    tripId: 'trip-201',
  },
  {
    id: 'thread-3',
    participantId: 'user-lucia',
    participantName: 'Lucía Herrera',
    participantInitials: 'LH',
    lastMessage: 'Gracias por el viaje.',
    lastMessageTime: 'Lun',
    unread: false,
    tripId: 'trip-302',
  },
];

const mockMessages = new Map([
  [
    'thread-1',
    [
      {
        id: 'msg-1',
        threadId: 'thread-1',
        text: '¡Hola! ¿Ya saliste?',
        fromMe: false,
        time: '10:25',
      },
      {
        id: 'msg-2',
        threadId: 'thread-1',
        text: 'Sí, en camino. Llego en 10 minutos.',
        fromMe: true,
        time: '10:26',
      },
      {
        id: 'msg-3',
        threadId: 'thread-1',
        text: '¿Nos encontramos en la puerta principal?',
        fromMe: false,
        time: '10:30',
      },
    ],
  ],
  [
    'thread-2',
    [
      {
        id: 'msg-4',
        threadId: 'thread-2',
        text: 'Buen día, ¿todo confirmado para mañana?',
        fromMe: true,
        time: 'Ayer 09:00',
      },
      {
        id: 'msg-5',
        threadId: 'thread-2',
        text: 'Sí, todo confirmado. Salgo a las 8:30.',
        fromMe: false,
        time: 'Ayer 09:15',
      },
      {
        id: 'msg-6',
        threadId: 'thread-2',
        text: 'Perfecto, te espero ahí.',
        fromMe: true,
        time: 'Ayer 09:20',
      },
    ],
  ],
  [
    'thread-3',
    [
      {
        id: 'msg-7',
        threadId: 'thread-3',
        text: 'Gracias por el viaje.',
        fromMe: false,
        time: 'Lun 14:30',
      },
      {
        id: 'msg-8',
        threadId: 'thread-3',
        text: 'Un placer, ¡buen viaje de vuelta!',
        fromMe: true,
        time: 'Lun 14:35',
      },
    ],
  ],
]);

export const chatRoutes = new Elysia({ prefix: '/chat' })
  .get('/threads', async ({ request, status }) => {
    const userId = await resolveSessionUserId(request);

    if (!userId) {
      return status(401, { message: 'Unauthorized' });
    }

    return { items: mockThreads, total: mockThreads.length };
  })
  .get(
    '/threads/:threadId/messages',
    async ({ params, request, status }) => {
      const userId = await resolveSessionUserId(request);

      if (!userId) {
        return status(401, { message: 'Unauthorized' });
      }

      const messages = mockMessages.get(params.threadId) ?? [];
      return { items: messages, total: messages.length };
    },
    {
      params: t.Object({
        threadId: t.String({ minLength: 1 }),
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

      const message = {
        id: `msg-${Date.now()}`,
        threadId: params.threadId,
        text: body.text,
        fromMe: true,
        time: new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }),
      };

      const existing = mockMessages.get(params.threadId) ?? [];
      mockMessages.set(params.threadId, [...existing, message]);

      return { item: message };
    },
    {
      params: t.Object({
        threadId: t.String({ minLength: 1 }),
      }),
      body: t.Object({
        text: t.String({ minLength: 1, maxLength: 4000 }),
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
