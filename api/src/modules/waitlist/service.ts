import { eq } from 'drizzle-orm';

import { sendEvolutionTextMessage } from '@car/integrations-ar';

import { env } from '../../config/env';
import { waitlistContacts } from '../../db/schema';
import { normalizePhoneForStorage } from '../../lib/phone';
import { db } from '../../lib/db';
import {
  waitlistSignupInputSchema,
  type WaitlistSignupInput,
  type WaitlistSignupResult,
} from './types';

type WaitlistContactRow = {
  id: string;
  name: string;
  phone: string;
  city: string | null;
  status: string;
  firstMessageSent: boolean;
  createdAt: Date | string;
};

type WaitlistRepository = {
  upsertContact(input: { name: string; phone: string; city?: string }): Promise<WaitlistContactRow>;
  markWelcomeSent(contactId: string): Promise<WaitlistContactRow>;
  markMessageFailed(contactId: string): Promise<WaitlistContactRow>;
};

type WaitlistMessageSender = (input: { phone: string; text: string }) => Promise<void>;

type WaitlistServiceOptions = {
  repository: WaitlistRepository;
  messageSender?: WaitlistMessageSender;
  welcomeMessageTemplate: string;
};

export class WaitlistServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly code: 'WAITLIST_INVALID_INPUT',
  ) {
    super(message);
    this.name = 'WaitlistServiceError';
  }
}

export class WaitlistService {
  constructor(private readonly options: WaitlistServiceOptions) {}

  private buildWelcomeMessage(name: string): string {
    return this.options.welcomeMessageTemplate.replaceAll('{{name}}', name);
  }

  private toContactResponse(contact: WaitlistContactRow): WaitlistSignupResult['contact'] {
    return {
      id: contact.id,
      name: contact.name,
      phone: contact.phone,
      city: contact.city,
      status: contact.status,
      firstMessageSent: contact.firstMessageSent,
      createdAt: new Date(contact.createdAt).toISOString(),
    };
  }

  async signup(input: WaitlistSignupInput): Promise<WaitlistSignupResult> {
    const parsed = waitlistSignupInputSchema.safeParse(input);

    if (!parsed.success) {
      throw new WaitlistServiceError(
        'Invalid waitlist signup payload',
        400,
        'WAITLIST_INVALID_INPUT',
      );
    }

    const normalizedPhone = normalizePhoneForStorage(parsed.data.phone);

    if (!normalizedPhone) {
      throw new WaitlistServiceError('Phone number must be valid', 400, 'WAITLIST_INVALID_INPUT');
    }

    const contact = await this.options.repository.upsertContact({
      name: parsed.data.name,
      phone: normalizedPhone.e164,
      city: parsed.data.city,
    });

    if (contact.firstMessageSent) {
      return {
        contact: this.toContactResponse(contact),
        message: {
          status: 'skipped',
          sent: false,
          reason: 'Welcome message already sent for this contact',
        },
      };
    }

    if (!this.options.messageSender) {
      return {
        contact: this.toContactResponse(contact),
        message: {
          status: 'skipped',
          sent: false,
          reason: 'Evolution API sending is disabled',
        },
      };
    }

    try {
      await this.options.messageSender({
        phone: contact.phone,
        text: this.buildWelcomeMessage(contact.name),
      });

      const updated = await this.options.repository.markWelcomeSent(contact.id);

      return {
        contact: this.toContactResponse(updated),
        message: {
          status: 'sent',
          sent: true,
        },
      };
    } catch (error) {
      const failed = await this.options.repository.markMessageFailed(contact.id);

      return {
        contact: this.toContactResponse(failed),
        message: {
          status: 'failed',
          sent: false,
          reason: error instanceof Error ? error.message : 'Could not send welcome message',
        },
      };
    }
  }
}

function buildDbRepository(): WaitlistRepository {
  return {
    async upsertContact(input) {
      const now = new Date();
      const inserted = await db
        .insert(waitlistContacts)
        .values({
          name: input.name,
          phone: input.phone,
          city: input.city ?? null,
          status: 'new',
          firstMessageSent: false,
          createdAt: now,
        })
        .onConflictDoUpdate({
          target: waitlistContacts.phone,
          set: {
            name: input.name,
            city: input.city ?? null,
          },
        })
        .returning({
          id: waitlistContacts.id,
          name: waitlistContacts.name,
          phone: waitlistContacts.phone,
          city: waitlistContacts.city,
          status: waitlistContacts.status,
          firstMessageSent: waitlistContacts.firstMessageSent,
          createdAt: waitlistContacts.createdAt,
        });

      const row = inserted[0];

      if (!row) {
        throw new Error('Failed to save waitlist contact');
      }

      return row;
    },
    async markWelcomeSent(contactId) {
      const updated = await db
        .update(waitlistContacts)
        .set({
          status: 'welcome_sent',
          firstMessageSent: true,
        })
        .where(eq(waitlistContacts.id, contactId))
        .returning({
          id: waitlistContacts.id,
          name: waitlistContacts.name,
          phone: waitlistContacts.phone,
          city: waitlistContacts.city,
          status: waitlistContacts.status,
          firstMessageSent: waitlistContacts.firstMessageSent,
          createdAt: waitlistContacts.createdAt,
        });

      const row = updated[0];

      if (!row) {
        throw new Error('Failed to mark welcome message as sent');
      }

      return row;
    },
    async markMessageFailed(contactId) {
      const updated = await db
        .update(waitlistContacts)
        .set({
          status: 'message_failed',
        })
        .where(eq(waitlistContacts.id, contactId))
        .returning({
          id: waitlistContacts.id,
          name: waitlistContacts.name,
          phone: waitlistContacts.phone,
          city: waitlistContacts.city,
          status: waitlistContacts.status,
          firstMessageSent: waitlistContacts.firstMessageSent,
          createdAt: waitlistContacts.createdAt,
        });

      const row = updated[0];

      if (!row) {
        throw new Error('Failed to mark waitlist message failure');
      }

      return row;
    },
  };
}

function buildMessageSender(): WaitlistMessageSender | undefined {
  if (!env.EVOLUTION_SEND_ENABLED) {
    return undefined;
  }

  return async ({ phone, text }) => {
    if (!env.EVOLUTION_API_KEY) {
      throw new Error('EVOLUTION_API_KEY is required when EVOLUTION_SEND_ENABLED is true');
    }

    const number = phone.replace(/\D/g, '');

    await sendEvolutionTextMessage({
      baseUrl: env.EVOLUTION_API_BASE_URL,
      apiKey: env.EVOLUTION_API_KEY,
      instanceName: env.EVOLUTION_INSTANCE_NAME,
      number,
      text,
      linkPreview: false,
    });
  };
}

let waitlistServiceSingleton: WaitlistService | null = null;

function createWaitlistService(options: WaitlistServiceOptions): WaitlistService {
  return new WaitlistService(options);
}

export function getWaitlistService(): WaitlistService {
  if (waitlistServiceSingleton) {
    return waitlistServiceSingleton;
  }

  waitlistServiceSingleton = createWaitlistService({
    repository: buildDbRepository(),
    messageSender: buildMessageSender(),
    welcomeMessageTemplate: env.WAITLIST_WELCOME_MESSAGE,
  });

  return waitlistServiceSingleton;
}
