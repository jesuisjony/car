import { afterEach, describe, expect, it, vi } from 'vitest';

import { Elysia } from 'elysia';

import { clearRateLimitStateForTests } from '../../src/lib/rate-limit';
import { WaitlistService, WaitlistServiceError } from '../../src/modules/waitlist/service';
import * as waitlistServiceModule from '../../src/modules/waitlist/service';
import { waitlistRoutes } from '../../src/modules/waitlist/routes';

function createRepositoryMock() {
  return {
    createContact: vi.fn(),
    markWelcomeSent: vi.fn(),
    markMessageFailed: vi.fn(),
  };
}

describe('waitlist service', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    clearRateLimitStateForTests();
  });

  it('exposes POST /api/waitlist/signup endpoint', async () => {
    const signup = vi.fn().mockResolvedValue({
      contact: {
        id: 'contact-9',
        name: 'Lucia',
        email: 'lucia@example.com',
        phone: '+5493415550009',
        city: 'Rosario',
        source: 'contact',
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
          source: 'contact',
          name: 'Lucia',
          email: 'lucia@example.com',
          phone: '+54 9 341 555 0009',
          city: 'Rosario',
        }),
      }),
    );

    expect(response.status).toBe(200);
    expect(signup).toHaveBeenCalledWith({
      source: 'contact',
      name: 'Lucia',
      email: 'lucia@example.com',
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
        email: 'lucia@example.com',
        phone: 'abc',
        city: 'Rosario',
      }),
    ).rejects.toBeInstanceOf(WaitlistServiceError);

    expect(repository.createContact).not.toHaveBeenCalled();
  });

  it('rate limits repeated waitlist signups for the same identity', async () => {
    const signup = vi.fn().mockResolvedValue({
      contact: {
        id: 'contact-10',
        name: 'Rate User',
        email: 'ratelimit@example.com',
        phone: '+5493415550010',
        city: 'Rosario',
        source: 'contact',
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

    for (let index = 0; index < 5; index += 1) {
      const response = await app.handle(
        new Request('http://localhost/api/waitlist/signup', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
          },
          body: JSON.stringify({
            source: 'contact',
            name: 'Rate User',
            email: 'ratelimit@example.com',
            phone: '+54 9 341 555 0010',
            city: 'Rosario',
          }),
        }),
      );

      expect(response.status).toBe(200);
    }

    const blockedResponse = await app.handle(
      new Request('http://localhost/api/waitlist/signup', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          source: 'contact',
          name: 'Rate User',
          email: 'ratelimit@example.com',
          phone: '+54 9 341 555 0010',
          city: 'Rosario',
        }),
      }),
    );

    const payload = (await blockedResponse.json()) as { code?: string; message?: string };

    expect(blockedResponse.status).toBe(429);
    expect(payload.code).toBe('WAITLIST_RATE_LIMITED');
    expect(signup).toHaveBeenCalledTimes(5);
  });

  it('saves contact and sends first welcome message', async () => {
    const repository = createRepositoryMock();
    const messageSender = vi.fn().mockResolvedValue(undefined);

    repository.createContact.mockResolvedValue({
      id: 'contact-1',
      name: 'Lucia',
      email: 'lucia@example.com',
      phone: '+5493415550001',
      city: 'Rosario',
      source: 'contact',
      status: 'new',
      firstMessageSent: false,
      createdAt: new Date('2026-05-07T12:00:00.000Z'),
    });

    repository.markWelcomeSent.mockResolvedValue({
      id: 'contact-1',
      name: 'Lucia',
      email: 'lucia@example.com',
      phone: '+5493415550001',
      city: 'Rosario',
      source: 'contact',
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
      source: 'contact',
      name: 'Lucia',
      email: 'lucia@example.com',
      phone: '+54 9 341 555 0001',
      city: 'Rosario',
    });

    expect(repository.createContact).toHaveBeenCalledWith({
      name: 'Lucia',
      email: 'lucia@example.com',
      phone: '+5493415550001',
      city: 'Rosario',
      source: 'contact',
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

  it('rejects an email that is already saved', async () => {
    const repository = createRepositoryMock();
    const messageSender = vi.fn().mockResolvedValue(undefined);

    repository.createContact.mockResolvedValue(null);

    const service = new WaitlistService({
      repository,
      messageSender,
      welcomeMessageTemplate: 'Hola {{name}}',
    });

    await expect(
      service.signup({
        name: 'Martin',
        email: 'martin@example.com',
        city: 'Buenos Aires',
      }),
    ).rejects.toMatchObject({
      code: 'WAITLIST_EMAIL_EXISTS',
      statusCode: 409,
    });

    expect(messageSender).not.toHaveBeenCalled();
    expect(repository.markWelcomeSent).not.toHaveBeenCalled();
  });

  it('keeps contact saved when Evolution send fails', async () => {
    const repository = createRepositoryMock();
    const messageSender = vi.fn().mockRejectedValue(new Error('Evolution API unavailable'));

    repository.createContact.mockResolvedValue({
      id: 'contact-3',
      name: 'Sofia',
      email: 'sofia@example.com',
      phone: '+5492615550001',
      city: 'Mendoza',
      source: 'contact',
      status: 'new',
      firstMessageSent: false,
      createdAt: new Date('2026-05-07T12:00:00.000Z'),
    });

    repository.markMessageFailed.mockResolvedValue({
      id: 'contact-3',
      name: 'Sofia',
      email: 'sofia@example.com',
      phone: '+5492615550001',
      city: 'Mendoza',
      source: 'contact',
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
      source: 'contact',
      name: 'Sofia',
      email: 'sofia@example.com',
      phone: '+54 9 261 555 0001',
      city: 'Mendoza',
    });

    expect(repository.createContact).toHaveBeenCalledTimes(1);
    expect(repository.markMessageFailed).toHaveBeenCalledWith('contact-3');
    expect(result.message.status).toBe('failed');
    expect(result.message.sent).toBe(false);
    expect(result.contact.firstMessageSent).toBe(false);
    expect(result.contact.status).toBe('message_failed');
  });
});
