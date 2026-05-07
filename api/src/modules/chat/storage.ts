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

function isR2TicketConfigReady(): boolean {
  return Boolean(
    env.CHAT_R2_ACCOUNT_ID &&
      env.CHAT_R2_ACCESS_KEY_ID &&
      env.CHAT_R2_SECRET_ACCESS_KEY &&
      env.CHAT_R2_BUCKET
  );
}

export function buildChatAttachmentUploadTicket(input: {
  bookingId: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
}): {
  objectKey: string;
  uploadUrl: string;
  expiresAt: string;
} {
  if (!isR2TicketConfigReady() || !env.CHAT_R2_PUBLIC_BASE_URL) {
    throw new Error('R2 upload ticket generation is not configured yet');
  }

  const now = Date.now();
  const expiresAt = new Date(now + env.CHAT_R2_SIGNED_URL_TTL_SECONDS * 1000);
  const ext = extensionForMimeType(input.mimeType);
  const objectKey = `chat/${input.bookingId}/${randomUUID()}.${ext}`;

  return {
    objectKey,
    uploadUrl: `${env.CHAT_R2_PUBLIC_BASE_URL.replace(/\/$/, '')}/${objectKey}`,
    expiresAt: expiresAt.toISOString()
  };
}