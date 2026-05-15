import { readFileSync } from 'node:fs';
import path from 'node:path';

import {
  notificationChannels,
  type NotificationCatalog,
  type NotificationChannel,
  type NotificationEventDefinition,
} from './types';

type MutableEvent = {
  name: string;
  audience: string;
  audienceLabel: string;
  title?: string;
  body?: string;
  channels?: NotificationChannel[];
};

const EVENT_LINE_REGEX = /^-\s+\*\*(.+?)\*\*/;
const TITLE_LINE_REGEX = /^\*\*T[i\u00ED]tulo\*\*\s*:\s*(.+)$/i;
const SUBTITLE_LINE_REGEX = /^\*\*Subt[i\u00ED]tulo\*\*\s*:\s*(.+)$/i;
const CHANNELS_LINE_REGEX = /^\*\*(Canales?|Channels?)\*\*\s*:\s*(.+)$/i;

function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function resolveDefaultChannels(markdown: string): NotificationChannel[] {
  // The document-level heading defines the default channel matrix for events.
  const normalized = markdown.toLowerCase();
  const channels: NotificationChannel[] = [];

  if (normalized.includes('push')) {
    channels.push('push');
  }

  if (
    normalized.includes('in-app') ||
    normalized.includes('in app') ||
    normalized.includes('in_app')
  ) {
    channels.push('in_app');
  }

  if (normalized.includes('email')) {
    channels.push('email');
  }

  if (channels.length === 0) {
    return ['in_app'];
  }

  return notificationChannels.filter((channel) => channels.includes(channel));
}

function resolveCatalogPath(explicitPath?: string): string {
  if (explicitPath) {
    return path.resolve(explicitPath);
  }

  const defaultFromApiDir = path.resolve(process.cwd(), '..', 'NOTIFICATIONS.md');

  try {
    readFileSync(defaultFromApiDir, 'utf8');
    return defaultFromApiDir;
  } catch {
    return path.resolve(process.cwd(), 'NOTIFICATIONS.md');
  }
}

function buildEventDefinition(
  mutable: MutableEvent,
  indexByKey: Map<string, number>,
  defaultChannels: NotificationChannel[],
): NotificationEventDefinition | null {
  if (!mutable.title || !mutable.body) {
    // Ignore incomplete definitions to keep runtime behavior deterministic.
    return null;
  }

  const audienceSlug = mutable.audience.length > 0 ? mutable.audience : 'general';
  const nameSlug = slugify(mutable.name);
  if (nameSlug.length === 0) {
    return null;
  }

  const baseKey = `${audienceSlug}.${nameSlug}`;
  const currentCount = indexByKey.get(baseKey) ?? 0;
  indexByKey.set(baseKey, currentCount + 1);

  const key = currentCount === 0 ? baseKey : `${baseKey}_${currentCount + 1}`;

  return {
    key,
    name: mutable.name,
    audience: audienceSlug,
    audienceLabel: mutable.audienceLabel,
    version: 1,
    defaultChannels:
      mutable.channels && mutable.channels.length > 0 ? mutable.channels : defaultChannels,
    templates: {
      in_app: {
        title: mutable.title,
        body: mutable.body,
      },
      push: {
        title: mutable.title,
        body: mutable.body,
      },
      email: {
        title: mutable.title,
        body: mutable.body,
      },
    },
    metadata: {
      source: 'NOTIFICATIONS.md',
    },
  };
}

export function loadNotificationCatalog(configPath?: string): NotificationCatalog {
  const sourcePath = resolveCatalogPath(configPath);
  const content = readFileSync(sourcePath, 'utf8');
  const lines = content.split(/\r?\n/);
  const defaultChannels = resolveDefaultChannels(content);

  const events: NotificationEventDefinition[] = [];
  const countsByBaseKey = new Map<string, number>();

  let currentAudienceSlug = 'general';
  let currentAudienceLabel = 'General';
  let currentEvent: MutableEvent | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (line.startsWith('### ')) {
      // Audience sections group events logically (for example passengers, drivers, chat).
      if (currentEvent) {
        const eventDefinition = buildEventDefinition(
          currentEvent,
          countsByBaseKey,
          defaultChannels,
        );
        if (eventDefinition) {
          events.push(eventDefinition);
        }
        currentEvent = null;
      }

      const audienceLabel = line.replace(/^###\s+/, '').trim();
      const audienceSlug = slugify(audienceLabel);
      currentAudienceSlug = audienceSlug.length > 0 ? audienceSlug : 'general';
      currentAudienceLabel = audienceLabel.length > 0 ? audienceLabel : 'General';
      continue;
    }

    const eventMatch = line.match(EVENT_LINE_REGEX);
    if (eventMatch) {
      if (currentEvent) {
        const eventDefinition = buildEventDefinition(
          currentEvent,
          countsByBaseKey,
          defaultChannels,
        );
        if (eventDefinition) {
          events.push(eventDefinition);
        }
      }

      const eventName = eventMatch[1]?.trim() ?? '';
      currentEvent = {
        name: eventName,
        audience: currentAudienceSlug,
        audienceLabel: currentAudienceLabel,
      };
      continue;
    }

    if (!currentEvent) {
      continue;
    }

    const titleMatch = line.match(TITLE_LINE_REGEX);
    if (titleMatch && titleMatch[1]) {
      currentEvent.title = titleMatch[1].trim();
      continue;
    }

    const subtitleMatch = line.match(SUBTITLE_LINE_REGEX);
    if (subtitleMatch && subtitleMatch[1]) {
      currentEvent.body = subtitleMatch[1].trim();
      continue;
    }

    const channelsMatch = line.match(CHANNELS_LINE_REGEX);
    if (channelsMatch && channelsMatch[2]) {
      const channelEntries = channelsMatch[2]
        .split(',')
        .map((entry) => entry.trim().toLowerCase())
        .filter((entry) => entry.length > 0);

      const normalizedChannels = notificationChannels.filter((channel) =>
        channelEntries.some((entry) => {
          if (channel === 'in_app') {
            return entry === 'in_app' || entry === 'in-app' || entry === 'in app';
          }

          return entry === channel;
        }),
      );

      if (normalizedChannels.length > 0) {
        currentEvent.channels = normalizedChannels;
      }
    }
  }

  if (currentEvent) {
    const eventDefinition = buildEventDefinition(currentEvent, countsByBaseKey, defaultChannels);
    if (eventDefinition) {
      events.push(eventDefinition);
    }
  }

  return {
    sourcePath,
    loadedAt: new Date(),
    events,
  };
}

export function createEventMap(
  catalog: NotificationCatalog,
): Map<string, NotificationEventDefinition> {
  return new Map(catalog.events.map((event) => [event.key, event]));
}
