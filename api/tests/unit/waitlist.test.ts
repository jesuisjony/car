import { afterEach, describe, expect, it, vi } from 'vitest';

import { Elysia } from 'elysia';

import { WaitlistService, WaitlistServiceError } from '../../src/modules/waitlist/service';
import * as waitlistServiceModule from '../../src/modules/waitlist/service';
import { waitlistRoutes } from '../../src/modules/waitlist/routes';

function createRepositoryMock() {
  return {
    upsertContact: vi.fn(),
    markWelcomeSent: vi.fn(),
    markMessageFailed: vi.fn(),
  };
}

describe('waitlist service', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('exposes POST /api/waitlist/signup endpoint', async () => {
    const signup = vi.fn().mockResolvedValue({
      contact: {
        id: 'contact-9',
        name: 'Lucia',
        phone: '+5493415550009',
        city: 'Rosario',
        status: 'welcome_sent',
        firstMessageSent: true,
        createdAt: '2026-05-07T12:00:00.000Z',
      },
      message: {
        status: 'sent',
        sent: true,
      },
    });

    vi.spyOn(waitlistServiceModule, 'getWaitlistService').mockReturnValue({
      signup,
    } as unknown as WaitlistService);

    const app = new Elysia().use(waitlistRoutes);

    const response = await app.handle(
      new Request('http://localhost/api/waitlist/signup', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          name: 'Lucia',
          phone: '+54 9 341 555 0009',
          city: 'Rosario',
        }),
      }),
    );

    expect(response.status).toBe(200);
    expect(signup).toHaveBeenCalledWith({
      name: 'Lucia',
      phone: '+54 9 341 555 0009',
      city: 'Rosario',
    });
  });

  it('rejects invalid phone input', async () => {
    const repository = createRepositoryMock();
    const service = new WaitlistService({
      repository,
      welcomeMessageTemplate: 'Hola {{name}}',
    });

    await expect(
      service.signup({
        name: 'Lucia',
        phone: 'abc',
        city: 'Rosario',
      }),
    ).rejects.toBeInstanceOf(WaitlistServiceError);

    expect(repository.upsertContact).not.toHaveBeenCalled();
  });

  it('saves contact and sends first welcome message', async () => {
    const repository = createRepositoryMock();
    const messageSender = vi.fn().mockResolvedValue(undefined);

    repository.upsertContact.mockResolvedValue({
      id: 'contact-1',
      name: 'Lucia',
      phone: '+5493415550001',
      city: 'Rosario',
      status: 'new',
      firstMessageSent: false,
      createdAt: new Date('2026-05-07T12:00:00.000Z'),
    });

    repository.markWelcomeSent.mockResolvedValue({
      id: 'contact-1',
      name: 'Lucia',
      phone: '+5493415550001',
      city: 'Rosario',
      status: 'welcome_sent',
      firstMessageSent: true,
      createdAt: new Date('2026-05-07T12:00:00.000Z'),
    });

    const service = new WaitlistService({
      repository,
      messageSender,
      welcomeMessageTemplate: 'Hola {{name}}, gracias por sumarte!',
    });

    const result = await service.signup({
      name: 'Lucia',
      phone: '+54 9 341 555 0001',
      city: 'Rosario',
    });

    expect(repository.upsertContact).toHaveBeenCalledWith({
      name: 'Lucia',
      phone: '+5493415550001',
      city: 'Rosario',
    });
    expect(messageSender).toHaveBeenCalledWith({
      phone: '+5493415550001',
      text: 'Hola Lucia, gracias por sumarte!',
    });
    expect(repository.markWelcomeSent).toHaveBeenCalledWith('contact-1');
    expect(result.message).toEqual({
      status: 'sent',
      sent: true,
    });
    expect(result.contact.firstMessageSent).toBe(true);
    expect(result.contact.status).toBe('welcome_sent');
  });

  it('does not resend when first message was already sent', async () => {
    const repository = createRepositoryMock();
    const messageSender = vi.fn().mockResolvedValue(undefined);

    repository.upsertContact.mockResolvedValue({
      id: 'contact-2',
      name: 'Martin',
      phone: '+5491166650001',
      city: 'Buenos Aires',
      status: 'welcome_sent',
      firstMessageSent: true,
      createdAt: new Date('2026-05-07T12:00:00.000Z'),
    });

    const service = new WaitlistService({
      repository,
      messageSender,
      welcomeMessageTemplate: 'Hola {{name}}',
    });

    const result = await service.signup({
      name: 'Martin',
      phone: '+54 9 11 6665 0001',
      city: 'Buenos Aires',
    });

    expect(messageSender).not.toHaveBeenCalled();
    expect(repository.markWelcomeSent).not.toHaveBeenCalled();
    expect(result.message.status).toBe('skipped');
    expect(result.contact.firstMessageSent).toBe(true);
  });

  it('keeps contact saved when Evolution send fails', async () => {
    const repository = createRepositoryMock();
    const messageSender = vi.fn().mockRejectedValue(new Error('Evolution API unavailable'));

    repository.upsertContact.mockResolvedValue({
      id: 'contact-3',
      name: 'Sofia',
      phone: '+5492615550001',
      city: 'Mendoza',
      status: 'new',
      firstMessageSent: false,
      createdAt: new Date('2026-05-07T12:00:00.000Z'),
    });

    repository.markMessageFailed.mockResolvedValue({
      id: 'contact-3',
      name: 'Sofia',
      phone: '+5492615550001',
      city: 'Mendoza',
      status: 'message_failed',
      firstMessageSent: false,
      createdAt: new Date('2026-05-07T12:00:00.000Z'),
    });

    const service = new WaitlistService({
      repository,
      messageSender,
      welcomeMessageTemplate: 'Hola {{name}}',
    });

    const result = await service.signup({
      name: 'Sofia',
      phone: '+54 9 261 555 0001',
      city: 'Mendoza',
    });

    expect(repository.upsertContact).toHaveBeenCalledTimes(1);
    expect(repository.markMessageFailed).toHaveBeenCalledWith('contact-3');
    expect(result.message.status).toBe('failed');
    expect(result.message.sent).toBe(false);
    expect(result.contact.firstMessageSent).toBe(false);
    expect(result.contact.status).toBe('message_failed');
  });
});
