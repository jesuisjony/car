import { describe, expect, it } from 'vitest';

import { chatSendMessageSchema } from '@car/shared';

describe('chat contracts', () => {
  it('accepts valid text messages', () => {
    const parsed = chatSendMessageSchema.parse({
      clientMessageId: 'f0841559-32f5-443f-9910-68453e594f90',
      messageType: 'text',
      text: 'Driver is arriving in 5 minutes',
    });

    expect(parsed.messageType).toBe('text');
  });

  it('requires attachment for image messages', () => {
    expect(() =>
      chatSendMessageSchema.parse({
        clientMessageId: 'f0841559-32f5-443f-9910-68453e594f90',
        messageType: 'image',
      }),
    ).toThrowError();
  });
});
