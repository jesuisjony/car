import { randomUUID } from 'node:crypto';

import { env } from '../../config/env';

function extensionForMimeType(mimeType: 'image/jpeg' | 'image/png' | 'image/webp'): string {
  if (mimeType === 'image/jpeg') {
    return 'jpg';
  }

  if (mimeType === 'image/png') {
    return 'png';
  }

  return 'webp';
}

function isBucketTicketConfigReady(): boolean {
  return Boolean(env.CHAT_STORAGE_BUCKET && env.CHAT_STORAGE_PUBLIC_BASE_URL);
}

export function buildChatAttachmentUploadTicket(input: {
  bookingId: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
}): {
  objectKey: string;
  uploadUrl: string;
  expiresAt: string;
} {
  if (!isBucketTicketConfigReady()) {
    throw new Error('Chat attachment bucket upload ticket generation is not configured yet');
  }

  const now = Date.now();
  const expiresAt = new Date(now + env.CHAT_STORAGE_SIGNED_URL_TTL_SECONDS * 1000);
  const ext = extensionForMimeType(input.mimeType);
  const objectKey = `chat/${input.bookingId}/${randomUUID()}.${ext}`;

  return {
    objectKey,
    uploadUrl: `${env.CHAT_STORAGE_PUBLIC_BASE_URL!.replace(/\/$/, '')}/${objectKey}`,
    expiresAt: expiresAt.toISOString(),
  };
}
