import { afterEach, describe, expect, it, vi } from 'vitest';

const originalBucket = process.env.CHAT_STORAGE_BUCKET;
const originalBaseUrl = process.env.CHAT_STORAGE_PUBLIC_BASE_URL;
const originalTtl = process.env.CHAT_STORAGE_SIGNED_URL_TTL_SECONDS;

async function loadStorageModule() {
  vi.resetModules();
  return await import('../../src/modules/chat/storage');
}

afterEach(() => {
  if (originalBucket === undefined) {
    delete process.env.CHAT_STORAGE_BUCKET;
  } else {
    process.env.CHAT_STORAGE_BUCKET = originalBucket;
  }

  if (originalBaseUrl === undefined) {
    delete process.env.CHAT_STORAGE_PUBLIC_BASE_URL;
  } else {
    process.env.CHAT_STORAGE_PUBLIC_BASE_URL = originalBaseUrl;
  }

  if (originalTtl === undefined) {
    delete process.env.CHAT_STORAGE_SIGNED_URL_TTL_SECONDS;
  } else {
    process.env.CHAT_STORAGE_SIGNED_URL_TTL_SECONDS = originalTtl;
  }

  vi.resetModules();
});

describe('chat attachment storage', () => {
  it('rejects upload ticket generation when bucket config is missing', async () => {
    delete process.env.CHAT_STORAGE_BUCKET;
    delete process.env.CHAT_STORAGE_PUBLIC_BASE_URL;

    const { buildChatAttachmentUploadTicket } = await loadStorageModule();

    expect(() =>
      buildChatAttachmentUploadTicket({
        bookingId: 'f0841559-32f5-443f-9910-68453e594f90',
        mimeType: 'image/png',
      }),
    ).toThrow('Chat attachment bucket upload ticket generation is not configured yet');
  });

  it('builds upload tickets from bucket config', async () => {
    process.env.CHAT_STORAGE_BUCKET = 'chat-attachments';
    process.env.CHAT_STORAGE_PUBLIC_BASE_URL = 'https://storage.railway.app/chat-attachments/';
    process.env.CHAT_STORAGE_SIGNED_URL_TTL_SECONDS = '120';

    const { buildChatAttachmentUploadTicket } = await loadStorageModule();
    const ticket = buildChatAttachmentUploadTicket({
      bookingId: 'f0841559-32f5-443f-9910-68453e594f90',
      mimeType: 'image/png',
    });

    expect(ticket.objectKey).toMatch(
      /^chat\/f0841559-32f5-443f-9910-68453e594f90\/[0-9a-f-]+\.png$/,
    );
    expect(ticket.uploadUrl).toBe(
      `https://storage.railway.app/chat-attachments/${ticket.objectKey}`,
    );
    expect(Date.parse(ticket.expiresAt)).toBeGreaterThan(Date.now());
  });
});
