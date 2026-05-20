import { z } from 'zod';

export const chatMessageTypeSchema = z.enum(['text', 'image']);

export const chatAttachmentSchema = z.object({
  objectKey: z.string().min(1),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  sizeBytes: z
    .number()
    .int()
    .positive()
    .max(5 * 1024 * 1024),
  sha256: z.string().regex(/^[a-f0-9]{64}$/i),
});

export const chatSendMessageSchema = z
  .object({
    clientMessageId: z.string().uuid(),
    messageType: chatMessageTypeSchema,
    text: z.string().min(1).max(4000).optional(),
    attachment: chatAttachmentSchema.optional(),
  })
  .superRefine((value, context) => {
    if (value.messageType === 'text' && !value.text) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Text is required for text messages',
        path: ['text'],
      });
    }

    if (value.messageType === 'image' && !value.attachment) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Attachment is required for image messages',
        path: ['attachment'],
      });
    }
  });

export const chatMessageSchema = z.object({
  id: z.string().uuid(),
  bookingId: z.string().uuid(),
  senderUserId: z.string().uuid(),
  messageType: chatMessageTypeSchema,
  text: z.string().nullable(),
  attachment: chatAttachmentSchema.nullable(),
  createdAt: z.string().datetime(),
});

export const chatHistoryResponseSchema = z.object({
  items: z.array(chatMessageSchema),
  total: z.number().int().nonnegative(),
  nextCursor: z.string().datetime().nullable(),
});

export const chatHistoryQuerySchema = z.object({
  limit: z.number().int().min(1).max(100).default(30),
  before: z.string().datetime().optional(),
});

export const chatThreadSummarySchema = z.object({
  id: z.string().uuid(),
  bookingId: z.string().uuid(),
  participantId: z.string().uuid(),
  participantName: z.string().min(1),
  participantInitials: z.string().min(1).max(3),
  originCity: z.string().min(1),
  destinationCity: z.string().min(1),
  departureAt: z.string().datetime(),
  lastMessage: z.string().nullable(),
  lastMessageAt: z.string().datetime().nullable(),
  unread: z.boolean(),
});

export const chatThreadListResponseSchema = z.object({
  items: z.array(chatThreadSummarySchema),
  total: z.number().int().nonnegative(),
});

export const chatThreadMessageSchema = chatMessageSchema.extend({
  threadId: z.string().uuid(),
  fromMe: z.boolean(),
});

export const chatThreadMessagesResponseSchema = z.object({
  items: z.array(chatThreadMessageSchema),
  total: z.number().int().nonnegative(),
  nextCursor: z.string().datetime().nullable(),
});

export const chatUploadTicketRequestSchema = z.object({
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  sizeBytes: z
    .number()
    .int()
    .positive()
    .max(5 * 1024 * 1024),
  sha256: z.string().regex(/^[a-f0-9]{64}$/i),
  fileName: z.string().min(1).max(255).optional(),
});

export const chatUploadTicketResponseSchema = z.object({
  objectKey: z.string().min(1),
  uploadUrl: z.string().url(),
  expiresAt: z.string().datetime(),
});

export const adminDecryptMessageRequestSchema = z.object({
  reason: z.string().min(5).max(500),
});

export const legalExportResponseSchema = z.object({
  bookingId: z.string().uuid(),
  exportedAt: z.string().datetime(),
  messages: z.array(chatMessageSchema),
  attachments: z.array(
    z.object({
      objectKey: z.string().min(1),
      mimeType: z.string().min(1),
      sizeBytes: z.number().int().positive(),
      sha256: z.string().regex(/^[a-f0-9]{64}$/i),
    }),
  ),
});

export type ChatMessageType = z.infer<typeof chatMessageTypeSchema>;
export type ChatAttachment = z.infer<typeof chatAttachmentSchema>;
export type ChatSendMessageInput = z.infer<typeof chatSendMessageSchema>;
export type ChatMessage = z.infer<typeof chatMessageSchema>;
export type ChatHistoryResponse = z.infer<typeof chatHistoryResponseSchema>;
export type ChatHistoryQuery = z.infer<typeof chatHistoryQuerySchema>;
export type ChatThreadSummary = z.infer<typeof chatThreadSummarySchema>;
export type ChatThreadListResponse = z.infer<typeof chatThreadListResponseSchema>;
export type ChatThreadMessage = z.infer<typeof chatThreadMessageSchema>;
export type ChatThreadMessagesResponse = z.infer<typeof chatThreadMessagesResponseSchema>;
export type ChatUploadTicketRequest = z.infer<typeof chatUploadTicketRequestSchema>;
export type ChatUploadTicketResponse = z.infer<typeof chatUploadTicketResponseSchema>;
export type AdminDecryptMessageRequest = z.infer<typeof adminDecryptMessageRequestSchema>;
export type LegalExportResponse = z.infer<typeof legalExportResponseSchema>;
