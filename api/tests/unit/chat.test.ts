import { describe, expect, it } from 'vitest';

import { chatSendMessageSchema, chatThreadListResponseSchema } from '@car/shared';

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

  it('accepts account chat thread summaries', () => {
    const parsed = chatThreadListResponseSchema.parse({
      items: [
        {
          id: 'f0841559-32f5-443f-9910-68453e594f90',
          bookingId: 'a6e5398c-dc95-435c-8941-3b9f8b961d89',
          participantId: 'c9a6a7dc-4c53-430f-93c7-317d4d947768',
          participantName: 'Manuel Belgrano',
          participantInitials: 'MB',
          originCity: 'Buenos Aires',
          destinationCity: 'Pinamar',
          departureAt: '2026-05-24T11:30:00.000Z',
          lastMessage: 'Perfecto, te espero ahi.',
          lastMessageAt: '2026-05-23T12:15:00.000Z',
          unread: false,
        },
      ],
      total: 1,
    });

    expect(parsed.items[0]?.participantInitials).toBe('MB');
  });
});
