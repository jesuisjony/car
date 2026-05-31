import { and, asc, desc, eq, inArray, isNull, lt, or } from 'drizzle-orm';
import { z } from 'zod';

import type {
  ChatAttachment,
  ChatHistoryResponse,
  ChatMessage,
  ChatSendMessageInput,
  ChatThreadListResponse,
  ChatThreadMessagesResponse,
  ChatUploadTicketRequest,
  ChatUploadTicketResponse,
  LegalExportResponse,
} from '@car/shared';
import { chatAttachmentSchema } from '@car/shared';

import { env } from '../../config/env';
import {
  bookings,
  chatAuditEvents,
  chatMessages,
  chatMessageAttachments,
  chatThreads,
  trips,
  users,
  userRoles,
} from '../../db/schema';
import { db } from '../../lib/db';
import { ApiError } from '../../lib/http-error';
import { decryptChatPayload, encryptChatPayload } from './crypto';
import { buildChatAttachmentUploadTicket } from './storage';

type BookingContext = {
  bookingId: string;
  bookingStatus: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  bookingCompletedAt: Date | null;
  driverUserId: string;
  passengerUserId: string;
};

type ThreadContext = BookingContext & {
  threadId: string;
};

const storedMessagePayloadSchema = z.object({
  text: z.string().nullable(),
  attachment: chatAttachmentSchema.nullable(),
});

export class ChatServiceError extends ApiError {
  constructor(statusCode: number, code: string, message: string) {
    super(statusCode, code, message);
  }
}

function getRetentionCutoffDate(completedAt: Date): Date {
  return new Date(completedAt.getTime() + env.CHAT_RETENTION_DAYS * 24 * 60 * 60 * 1000);
}

function isRetentionExpired(completedAt: Date | null): boolean {
  if (!completedAt) {
    return false;
  }

  return Date.now() > getRetentionCutoffDate(completedAt).getTime();
}

async function resolveBookingContext(bookingId: string): Promise<BookingContext> {
  const row = await db
    .select({
      bookingId: bookings.id,
      bookingStatus: bookings.status,
      bookingCompletedAt: bookings.completedAt,
      driverUserId: trips.driverUserId,
      passengerUserId: bookings.passengerUserId,
    })
    .from(bookings)
    .innerJoin(trips, eq(bookings.tripId, trips.id))
    .where(and(eq(bookings.id, bookingId), isNull(bookings.deletedAt), isNull(trips.deletedAt)))
    .limit(1);

  if (!row[0]) {
    throw new ChatServiceError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
  }

  return row[0];
}

async function requireParticipantContext(
  bookingId: string,
  actorUserId: string,
): Promise<BookingContext> {
  const context = await resolveBookingContext(bookingId);

  if (context.driverUserId !== actorUserId && context.passengerUserId !== actorUserId) {
    throw new ChatServiceError(403, 'FORBIDDEN', 'User is not part of this booking chat');
  }

  return context;
}

async function requireAdminRole(actorUserId: string): Promise<void> {
  const role = await db
    .select({ id: userRoles.id })
    .from(userRoles)
    .where(and(eq(userRoles.userId, actorUserId), inArray(userRoles.role, ['superadmin', 'admin'])))
    .limit(1);

  if (!role[0]) {
    throw new ChatServiceError(403, 'ADMIN_REQUIRED', 'Admin role is required');
  }
}

async function ensureThread(bookingId: string): Promise<{ id: string; bookingId: string }> {
  const existing = await db
    .select({ id: chatThreads.id, bookingId: chatThreads.bookingId })
    .from(chatThreads)
    .where(eq(chatThreads.bookingId, bookingId))
    .limit(1);

  if (existing[0]) {
    return existing[0];
  }

  await db
    .insert(chatThreads)
    .values({ bookingId })
    .onConflictDoNothing({ target: chatThreads.bookingId });

  const created = await db
    .select({ id: chatThreads.id, bookingId: chatThreads.bookingId })
    .from(chatThreads)
    .where(eq(chatThreads.bookingId, bookingId))
    .limit(1);

  if (!created[0]) {
    throw new ChatServiceError(
      500,
      'THREAD_INIT_FAILED',
      'Could not initialize booking chat thread',
    );
  }

  return created[0];
}

async function getThreadByBooking(
  bookingId: string,
): Promise<{ id: string; bookingId: string } | null> {
  const rows = await db
    .select({ id: chatThreads.id, bookingId: chatThreads.bookingId })
    .from(chatThreads)
    .where(eq(chatThreads.bookingId, bookingId))
    .limit(1);

  return rows[0] ?? null;
}

async function resolveThreadContext(threadId: string): Promise<ThreadContext> {
  const row = await db
    .select({
      threadId: chatThreads.id,
      bookingId: bookings.id,
      bookingStatus: bookings.status,
      bookingCompletedAt: bookings.completedAt,
      driverUserId: trips.driverUserId,
      passengerUserId: bookings.passengerUserId,
    })
    .from(chatThreads)
    .innerJoin(bookings, eq(chatThreads.bookingId, bookings.id))
    .innerJoin(trips, eq(bookings.tripId, trips.id))
    .where(and(eq(chatThreads.id, threadId), isNull(bookings.deletedAt), isNull(trips.deletedAt)))
    .limit(1);

  if (!row[0]) {
    throw new ChatServiceError(404, 'THREAD_NOT_FOUND', 'Chat thread not found');
  }

  return row[0];
}

async function requireParticipantThreadContext(
  threadId: string,
  actorUserId: string,
): Promise<ThreadContext> {
  const context = await resolveThreadContext(threadId);

  if (context.driverUserId !== actorUserId && context.passengerUserId !== actorUserId) {
    throw new ChatServiceError(403, 'FORBIDDEN', 'User is not part of this booking chat');
  }

  return context;
}

async function writeAuditEvent(input: {
  actorUserId: string | null;
  eventType:
    | 'message_sent'
    | 'message_read'
    | 'admin_decrypt'
    | 'legal_export'
    | 'retention_purge'
    | 'upload_ticket_issued';
  bookingId?: string;
  threadId?: string;
  messageId?: string;
  reason?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  await db.insert(chatAuditEvents).values({
    actorUserId: input.actorUserId,
    eventType: input.eventType,
    bookingId: input.bookingId,
    threadId: input.threadId,
    messageId: input.messageId,
    reason: input.reason,
    metadata: input.metadata ?? {},
  });
}

async function purgeExpiredBookingMessages(
  bookingContext: BookingContext,
  actorUserId: string | null,
): Promise<void> {
  if (!isRetentionExpired(bookingContext.bookingCompletedAt)) {
    return;
  }

  const thread = await getThreadByBooking(bookingContext.bookingId);

  if (!thread) {
    return;
  }

  const deleted = await db
    .update(chatMessages)
    .set({ deletedAt: new Date() })
    .where(and(eq(chatMessages.threadId, thread.id), isNull(chatMessages.deletedAt)))
    .returning({ id: chatMessages.id });

  if (deleted.length === 0) {
    return;
  }

  await writeAuditEvent({
    actorUserId,
    eventType: 'retention_purge',
    bookingId: bookingContext.bookingId,
    threadId: thread.id,
    metadata: {
      deletedCount: deleted.length,
      retentionDays: env.CHAT_RETENTION_DAYS,
      bookingCompletedAt: bookingContext.bookingCompletedAt?.toISOString() ?? null,
    },
  });
}

async function decodeMessage(row: {
  id: string;
  bookingId: string;
  senderUserId: string;
  messageType: 'text' | 'image';
  encryptedContent: string;
  iv: string;
  authTag: string;
  keyVersion: number;
  createdAt: Date;
  attachment: ChatAttachment | null;
}): Promise<ChatMessage> {
  const decryptedRaw = await decryptChatPayload({
    encryptedContent: row.encryptedContent,
    iv: row.iv,
    authTag: row.authTag,
    keyVersion: row.keyVersion,
  });

  const payload = storedMessagePayloadSchema.parse(JSON.parse(decryptedRaw) as unknown);

  return {
    id: row.id,
    bookingId: row.bookingId,
    senderUserId: row.senderUserId,
    messageType: row.messageType,
    text: payload.text,
    attachment: payload.attachment ?? row.attachment,
    createdAt: row.createdAt.toISOString(),
  };
}

async function fetchAttachmentsByMessageIds(
  messageIds: string[],
): Promise<Map<string, ChatAttachment>> {
  if (messageIds.length === 0) {
    return new Map();
  }

  const rows = await db
    .select({
      messageId: chatMessageAttachments.messageId,
      objectKey: chatMessageAttachments.objectKey,
      mimeType: chatMessageAttachments.mimeType,
      sizeBytes: chatMessageAttachments.sizeBytes,
      sha256: chatMessageAttachments.sha256,
    })
    .from(chatMessageAttachments)
    .where(inArray(chatMessageAttachments.messageId, messageIds));

  const map = new Map<string, ChatAttachment>();

  for (const row of rows) {
    const attachment = chatAttachmentSchema.parse({
      objectKey: row.objectKey,
      mimeType: row.mimeType,
      sizeBytes: row.sizeBytes,
      sha256: row.sha256,
    });
    map.set(row.messageId, attachment);
  }

  return map;
}

function getInitials(fullName: string): string {
  const initials = fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return initials || '?';
}

export async function assertUserCanAccessBookingChat(
  bookingId: string,
  actorUserId: string,
): Promise<void> {
  await requireParticipantContext(bookingId, actorUserId);
}

export async function listChatThreadsForUser(actorUserId: string): Promise<ChatThreadListResponse> {
  const rows = await db
    .select({
      threadId: chatThreads.id,
      bookingId: bookings.id,
      bookingStatus: bookings.status,
      bookingCompletedAt: bookings.completedAt,
      threadCreatedAt: chatThreads.createdAt,
      driverUserId: trips.driverUserId,
      passengerUserId: bookings.passengerUserId,
      originCity: trips.pickupPointName,
      destinationCity: trips.dropoffPointName,
      departureAt: trips.departureAt,
    })
    .from(chatThreads)
    .innerJoin(bookings, eq(chatThreads.bookingId, bookings.id))
    .innerJoin(trips, eq(bookings.tripId, trips.id))
    .where(
      and(
        or(eq(trips.driverUserId, actorUserId), eq(bookings.passengerUserId, actorUserId)),
        isNull(bookings.deletedAt),
        isNull(trips.deletedAt),
      ),
    )
    .orderBy(desc(chatThreads.createdAt));

  const activeRows: typeof rows = [];

  for (const row of rows) {
    const bookingContext: BookingContext = {
      bookingId: row.bookingId,
      bookingStatus: row.bookingStatus,
      bookingCompletedAt: row.bookingCompletedAt,
      driverUserId: row.driverUserId,
      passengerUserId: row.passengerUserId,
    };

    await purgeExpiredBookingMessages(bookingContext, actorUserId);

    if (!isRetentionExpired(row.bookingCompletedAt)) {
      activeRows.push(row);
    }
  }

  if (activeRows.length === 0) {
    return { items: [], total: 0 };
  }

  const participantIds = Array.from(
    new Set(
      activeRows.map((row) =>
        row.driverUserId === actorUserId ? row.passengerUserId : row.driverUserId,
      ),
    ),
  );

  const participantRows = await db
    .select({
      id: users.id,
      fullName: users.fullName,
    })
    .from(users)
    .where(inArray(users.id, participantIds));

  const participantsById = new Map(participantRows.map((user) => [user.id, user]));
  const threadIds = activeRows.map((row) => row.threadId);
  const threadsById = new Map(activeRows.map((row) => [row.threadId, row]));
  const messageRows = await db
    .select({
      id: chatMessages.id,
      threadId: chatMessages.threadId,
      senderUserId: chatMessages.senderUserId,
      messageType: chatMessages.messageType,
      encryptedContent: chatMessages.encryptedContent,
      iv: chatMessages.iv,
      authTag: chatMessages.authTag,
      keyVersion: chatMessages.keyVersion,
      createdAt: chatMessages.createdAt,
    })
    .from(chatMessages)
    .where(and(inArray(chatMessages.threadId, threadIds), isNull(chatMessages.deletedAt)))
    .orderBy(desc(chatMessages.createdAt));

  const latestMessagesByThreadId = new Map<string, ChatMessage>();

  for (const row of messageRows) {
    if (latestMessagesByThreadId.has(row.threadId)) {
      continue;
    }

    const thread = threadsById.get(row.threadId);

    if (!thread) {
      continue;
    }

    latestMessagesByThreadId.set(
      row.threadId,
      await decodeMessage({
        id: row.id,
        bookingId: thread.bookingId,
        senderUserId: row.senderUserId,
        messageType: row.messageType,
        encryptedContent: row.encryptedContent,
        iv: row.iv,
        authTag: row.authTag,
        keyVersion: row.keyVersion,
        createdAt: row.createdAt,
        attachment: null,
      }),
    );
  }

  const items = activeRows
    .map((row) => {
      const participantId =
        row.driverUserId === actorUserId ? row.passengerUserId : row.driverUserId;
      const participant = participantsById.get(participantId);
      const lastMessage = latestMessagesByThreadId.get(row.threadId);

      return {
        id: row.threadId,
        bookingId: row.bookingId,
        participantId,
        participantName: participant?.fullName ?? 'Usuario',
        participantInitials: getInitials(participant?.fullName ?? 'Usuario'),
        originCity: row.originCity,
        destinationCity: row.destinationCity,
        departureAt: row.departureAt.toISOString(),
        lastMessage:
          lastMessage?.text ??
          (lastMessage?.attachment ? 'Imagen adjunta' : 'No hay mensajes en esta conversación.'),
        lastMessageAt: lastMessage?.createdAt ?? null,
        unread: false,
      };
    })
    .sort((left, right) => {
      const leftThread = threadsById.get(left.id);
      const rightThread = threadsById.get(right.id);
      const leftTime = left.lastMessageAt
        ? Date.parse(left.lastMessageAt)
        : (leftThread?.threadCreatedAt.getTime() ?? 0);
      const rightTime = right.lastMessageAt
        ? Date.parse(right.lastMessageAt)
        : (rightThread?.threadCreatedAt.getTime() ?? 0);

      return rightTime - leftTime;
    });

  return {
    items,
    total: items.length,
  };
}

export async function createChatMessage(input: {
  bookingId: string;
  actorUserId: string;
  payload: ChatSendMessageInput;
}): Promise<ChatMessage> {
  const bookingContext = await requireParticipantContext(input.bookingId, input.actorUserId);
  await purgeExpiredBookingMessages(bookingContext, input.actorUserId);

  if (isRetentionExpired(bookingContext.bookingCompletedAt)) {
    throw new ChatServiceError(410, 'RETENTION_EXPIRED', 'This chat is outside retention window');
  }

  const thread = await ensureThread(input.bookingId);

  const existing = await db
    .select({
      id: chatMessages.id,
      senderUserId: chatMessages.senderUserId,
      messageType: chatMessages.messageType,
      encryptedContent: chatMessages.encryptedContent,
      iv: chatMessages.iv,
      authTag: chatMessages.authTag,
      keyVersion: chatMessages.keyVersion,
      createdAt: chatMessages.createdAt,
    })
    .from(chatMessages)
    .where(
      and(
        eq(chatMessages.threadId, thread.id),
        eq(chatMessages.clientMessageId, input.payload.clientMessageId),
        isNull(chatMessages.deletedAt),
      ),
    )
    .limit(1);

  if (existing[0]) {
    const existingAttachments = await fetchAttachmentsByMessageIds([existing[0].id]);
    return decodeMessage({
      id: existing[0].id,
      bookingId: input.bookingId,
      senderUserId: existing[0].senderUserId,
      messageType: existing[0].messageType,
      encryptedContent: existing[0].encryptedContent,
      iv: existing[0].iv,
      authTag: existing[0].authTag,
      keyVersion: existing[0].keyVersion,
      createdAt: existing[0].createdAt,
      attachment: existingAttachments.get(existing[0].id) ?? null,
    });
  }

  const serializedPayload = JSON.stringify({
    text: input.payload.messageType === 'text' ? (input.payload.text?.trim() ?? null) : null,
    attachment: input.payload.messageType === 'image' ? (input.payload.attachment ?? null) : null,
  });

  const encrypted = await encryptChatPayload(serializedPayload);

  const inserted = await db
    .insert(chatMessages)
    .values({
      threadId: thread.id,
      senderUserId: input.actorUserId,
      clientMessageId: input.payload.clientMessageId,
      messageType: input.payload.messageType,
      encryptedContent: encrypted.encryptedContent,
      iv: encrypted.iv,
      authTag: encrypted.authTag,
      keyVersion: encrypted.keyVersion,
    })
    .returning({
      id: chatMessages.id,
      senderUserId: chatMessages.senderUserId,
      messageType: chatMessages.messageType,
      encryptedContent: chatMessages.encryptedContent,
      iv: chatMessages.iv,
      authTag: chatMessages.authTag,
      keyVersion: chatMessages.keyVersion,
      createdAt: chatMessages.createdAt,
    });

  if (!inserted[0]) {
    throw new ChatServiceError(500, 'MESSAGE_INSERT_FAILED', 'Could not create chat message');
  }

  if (input.payload.attachment) {
    await db.insert(chatMessageAttachments).values({
      messageId: inserted[0].id,
      objectKey: input.payload.attachment.objectKey,
      mimeType: input.payload.attachment.mimeType,
      sizeBytes: input.payload.attachment.sizeBytes,
      sha256: input.payload.attachment.sha256,
    });
  }

  await writeAuditEvent({
    actorUserId: input.actorUserId,
    eventType: 'message_sent',
    bookingId: input.bookingId,
    threadId: thread.id,
    messageId: inserted[0].id,
    metadata: {
      messageType: inserted[0].messageType,
    },
  });

  return decodeMessage({
    id: inserted[0].id,
    bookingId: input.bookingId,
    senderUserId: inserted[0].senderUserId,
    messageType: inserted[0].messageType,
    encryptedContent: inserted[0].encryptedContent,
    iv: inserted[0].iv,
    authTag: inserted[0].authTag,
    keyVersion: inserted[0].keyVersion,
    createdAt: inserted[0].createdAt,
    attachment: input.payload.attachment ?? null,
  });
}

export async function createChatMessageInThread(input: {
  threadId: string;
  actorUserId: string;
  payload: ChatSendMessageInput;
}): Promise<ChatMessage> {
  const threadContext = await requireParticipantThreadContext(input.threadId, input.actorUserId);

  return createChatMessage({
    bookingId: threadContext.bookingId,
    actorUserId: input.actorUserId,
    payload: input.payload,
  });
}

export async function listChatMessages(input: {
  bookingId: string;
  actorUserId: string;
  limit: number;
  before?: string;
}): Promise<ChatHistoryResponse> {
  const bookingContext = await requireParticipantContext(input.bookingId, input.actorUserId);
  await purgeExpiredBookingMessages(bookingContext, input.actorUserId);

  const thread = await getThreadByBooking(input.bookingId);

  if (!thread) {
    return {
      items: [],
      total: 0,
      nextCursor: null,
    };
  }

  const beforeDate = input.before ? new Date(input.before) : undefined;

  const whereCondition = beforeDate
    ? and(
        eq(chatMessages.threadId, thread.id),
        isNull(chatMessages.deletedAt),
        lt(chatMessages.createdAt, beforeDate),
      )
    : and(eq(chatMessages.threadId, thread.id), isNull(chatMessages.deletedAt));

  const rows = await db
    .select({
      id: chatMessages.id,
      senderUserId: chatMessages.senderUserId,
      messageType: chatMessages.messageType,
      encryptedContent: chatMessages.encryptedContent,
      iv: chatMessages.iv,
      authTag: chatMessages.authTag,
      keyVersion: chatMessages.keyVersion,
      createdAt: chatMessages.createdAt,
    })
    .from(chatMessages)
    .where(whereCondition)
    .orderBy(desc(chatMessages.createdAt))
    .limit(input.limit);

  const attachmentsByMessageId = await fetchAttachmentsByMessageIds(rows.map((row) => row.id));
  const decoded: ChatMessage[] = [];

  for (const row of rows) {
    decoded.push(
      await decodeMessage({
        id: row.id,
        bookingId: input.bookingId,
        senderUserId: row.senderUserId,
        messageType: row.messageType,
        encryptedContent: row.encryptedContent,
        iv: row.iv,
        authTag: row.authTag,
        keyVersion: row.keyVersion,
        createdAt: row.createdAt,
        attachment: attachmentsByMessageId.get(row.id) ?? null,
      }),
    );
  }

  await writeAuditEvent({
    actorUserId: input.actorUserId,
    eventType: 'message_read',
    bookingId: input.bookingId,
    threadId: thread.id,
    metadata: {
      limit: input.limit,
      resultCount: decoded.length,
    },
  });

  const ordered = decoded.reverse();
  const nextCursor =
    rows.length === input.limit ? (rows[rows.length - 1]?.createdAt.toISOString() ?? null) : null;

  return {
    items: ordered,
    total: ordered.length,
    nextCursor,
  };
}

export async function listChatMessagesForThread(input: {
  threadId: string;
  actorUserId: string;
  limit: number;
  before?: string;
}): Promise<ChatThreadMessagesResponse> {
  const threadContext = await requireParticipantThreadContext(input.threadId, input.actorUserId);
  const response = await listChatMessages({
    bookingId: threadContext.bookingId,
    actorUserId: input.actorUserId,
    limit: input.limit,
    before: input.before,
  });

  return {
    items: response.items.map((message) => ({
      ...message,
      threadId: input.threadId,
      fromMe: message.senderUserId === input.actorUserId,
    })),
    total: response.total,
    nextCursor: response.nextCursor,
  };
}

export async function decryptMessageForAdmin(input: {
  actorUserId: string;
  messageId: string;
  reason: string;
}): Promise<ChatMessage> {
  await requireAdminRole(input.actorUserId);

  const row = await db
    .select({
      id: chatMessages.id,
      senderUserId: chatMessages.senderUserId,
      messageType: chatMessages.messageType,
      encryptedContent: chatMessages.encryptedContent,
      iv: chatMessages.iv,
      authTag: chatMessages.authTag,
      keyVersion: chatMessages.keyVersion,
      createdAt: chatMessages.createdAt,
      bookingId: chatThreads.bookingId,
    })
    .from(chatMessages)
    .innerJoin(chatThreads, eq(chatMessages.threadId, chatThreads.id))
    .where(eq(chatMessages.id, input.messageId))
    .limit(1);

  if (!row[0]) {
    throw new ChatServiceError(404, 'MESSAGE_NOT_FOUND', 'Message not found');
  }

  const attachmentsByMessageId = await fetchAttachmentsByMessageIds([row[0].id]);

  const decrypted = await decodeMessage({
    id: row[0].id,
    bookingId: row[0].bookingId,
    senderUserId: row[0].senderUserId,
    messageType: row[0].messageType,
    encryptedContent: row[0].encryptedContent,
    iv: row[0].iv,
    authTag: row[0].authTag,
    keyVersion: row[0].keyVersion,
    createdAt: row[0].createdAt,
    attachment: attachmentsByMessageId.get(row[0].id) ?? null,
  });

  await writeAuditEvent({
    actorUserId: input.actorUserId,
    eventType: 'admin_decrypt',
    bookingId: row[0].bookingId,
    messageId: row[0].id,
    reason: input.reason,
    metadata: {
      messageType: row[0].messageType,
    },
  });

  return decrypted;
}

export async function exportBookingChatForLegal(input: {
  actorUserId: string;
  bookingId: string;
  reason: string;
}): Promise<LegalExportResponse> {
  await requireAdminRole(input.actorUserId);
  const bookingContext = await resolveBookingContext(input.bookingId);
  await purgeExpiredBookingMessages(bookingContext, input.actorUserId);

  const thread = await getThreadByBooking(input.bookingId);

  if (!thread) {
    await writeAuditEvent({
      actorUserId: input.actorUserId,
      eventType: 'legal_export',
      bookingId: input.bookingId,
      reason: input.reason,
      metadata: {
        exportedCount: 0,
      },
    });

    return {
      bookingId: input.bookingId,
      exportedAt: new Date().toISOString(),
      messages: [],
      attachments: [],
    };
  }

  const rows = await db
    .select({
      id: chatMessages.id,
      senderUserId: chatMessages.senderUserId,
      messageType: chatMessages.messageType,
      encryptedContent: chatMessages.encryptedContent,
      iv: chatMessages.iv,
      authTag: chatMessages.authTag,
      keyVersion: chatMessages.keyVersion,
      createdAt: chatMessages.createdAt,
    })
    .from(chatMessages)
    .where(and(eq(chatMessages.threadId, thread.id), isNull(chatMessages.deletedAt)))
    .orderBy(asc(chatMessages.createdAt));

  const attachmentsByMessageId = await fetchAttachmentsByMessageIds(rows.map((row) => row.id));

  const messages: ChatMessage[] = [];

  for (const row of rows) {
    messages.push(
      await decodeMessage({
        id: row.id,
        bookingId: input.bookingId,
        senderUserId: row.senderUserId,
        messageType: row.messageType,
        encryptedContent: row.encryptedContent,
        iv: row.iv,
        authTag: row.authTag,
        keyVersion: row.keyVersion,
        createdAt: row.createdAt,
        attachment: attachmentsByMessageId.get(row.id) ?? null,
      }),
    );
  }

  await writeAuditEvent({
    actorUserId: input.actorUserId,
    eventType: 'legal_export',
    bookingId: input.bookingId,
    threadId: thread.id,
    reason: input.reason,
    metadata: {
      exportedCount: messages.length,
    },
  });

  return {
    bookingId: input.bookingId,
    exportedAt: new Date().toISOString(),
    messages,
    attachments: messages
      .filter((message): message is ChatMessage & { attachment: ChatAttachment } =>
        Boolean(message.attachment),
      )
      .map((message) => message.attachment),
  };
}

export async function issueBookingAttachmentUploadTicket(input: {
  bookingId: string;
  actorUserId: string;
  payload: ChatUploadTicketRequest;
}): Promise<ChatUploadTicketResponse> {
  const bookingContext = await requireParticipantContext(input.bookingId, input.actorUserId);
  await purgeExpiredBookingMessages(bookingContext, input.actorUserId);

  if (isRetentionExpired(bookingContext.bookingCompletedAt)) {
    throw new ChatServiceError(410, 'RETENTION_EXPIRED', 'This chat is outside retention window');
  }

  const thread = await ensureThread(input.bookingId);
  const ticket = buildChatAttachmentUploadTicket({
    bookingId: input.bookingId,
    mimeType: input.payload.mimeType,
  });

  await writeAuditEvent({
    actorUserId: input.actorUserId,
    eventType: 'upload_ticket_issued',
    bookingId: input.bookingId,
    threadId: thread.id,
    metadata: {
      objectKey: ticket.objectKey,
      mimeType: input.payload.mimeType,
      sizeBytes: input.payload.sizeBytes,
    },
  });

  return ticket;
}
