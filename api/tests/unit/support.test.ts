import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Elysia } from 'elysia';

import * as supportModule from '../../src/modules/support/service';
import { auth } from '../../src/modules/auth/better-auth';
import { chatwootWebhooksRoutes, supportRoutes } from '../../src/modules/support/routes';

vi.mock('../../src/modules/auth/better-auth', () => ({
  auth: {
    api: {
      getSession: vi.fn().mockResolvedValue({
        user: {
          id: '11111111-1111-1111-1111-111111111111',
        },
      }),
    },
  },
}));

describe('support routes', () => {
  beforeEach(() => {
    vi.mocked(auth.api.getSession).mockResolvedValue({
      user: {
        id: '11111111-1111-1111-1111-111111111111',
      },
    } as Awaited<ReturnType<typeof auth.api.getSession>>);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('exposes POST /support/chatwoot/bootstrap', async () => {
    vi.spyOn(supportModule, 'getSupportService').mockReturnValue({
      bootstrapClientSession: vi.fn().mockResolvedValue({
        provider: 'chatwoot',
        baseUrl: 'https://app.chatwoot.example',
        inboxIdentifier: 'inbox_identifier',
        contactIdentifier: '11111111-1111-1111-1111-111111111111',
        identifierHash: null,
      }),
    } as unknown as supportModule.SupportService);

    const app = new Elysia().use(supportRoutes);

    const response = await app.handle(
      new Request('http://localhost/support/chatwoot/bootstrap', {
        method: 'POST',
      }),
    );

    expect(response.status).toBe(200);
  });

  it('opens a support conversation', async () => {
    const openSupportConversation = vi.fn().mockResolvedValue({
      provider: 'chatwoot',
      contactId: 101,
      conversationId: 501,
      messageId: 901,
    });

    vi.spyOn(supportModule, 'getSupportService').mockReturnValue({
      openSupportConversation,
    } as unknown as supportModule.SupportService);

    const app = new Elysia().use(supportRoutes);

    const response = await app.handle(
      new Request('http://localhost/support/chatwoot/conversations', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          source: 'app',
          initialMessage: 'Need help with a booking',
        }),
      }),
    );

    expect(response.status).toBe(200);
    expect(openSupportConversation).toHaveBeenCalledWith('11111111-1111-1111-1111-111111111111', {
      source: 'app',
      initialMessage: 'Need help with a booking',
    });
  });

  it('accepts chatwoot webhooks via /webhooks/chatwoot', async () => {
    const processChatwootWebhook = vi.fn().mockReturnValue({
      accepted: true,
      signatureVerified: true,
      event: 'message_created',
      conversationId: 501,
    });

    vi.spyOn(supportModule, 'getSupportService').mockReturnValue({
      processChatwootWebhook,
    } as unknown as supportModule.SupportService);

    const app = new Elysia().use(chatwootWebhooksRoutes);

    const response = await app.handle(
      new Request('http://localhost/webhooks/chatwoot', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-chatwoot-signature': 'sha256=test',
        },
        body: JSON.stringify({
          event: 'message_created',
          conversation: {
            id: 501,
          },
        }),
      }),
    );

    expect(response.status).toBe(200);
    expect(processChatwootWebhook).toHaveBeenCalledTimes(1);
  });
});
