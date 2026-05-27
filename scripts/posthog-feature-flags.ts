#!/usr/bin/env bun
import { existsSync, readFileSync } from 'node:fs';

import {
  featureFlagDefaults,
  type FeatureFlagKey,
} from '../packages/shared/src/types/feature-flags';

type JsonObject = Record<string, unknown>;

type FeatureFlagProperty = {
  key: string;
  type?: 'person' | 'cohort' | 'group' | 'flag';
  value?: unknown;
  operator: string;
};

type FeatureFlagGroup = {
  properties?: FeatureFlagProperty[];
  rollout_percentage?: number;
  variant?: string | null;
  aggregation_group_type_index?: number | null;
};

type FeatureFlagFilters = {
  groups?: FeatureFlagGroup[];
  multivariate?: unknown;
  aggregation_group_type_index?: number | null;
  payloads?: Record<string, string>;
  super_groups?: JsonObject[];
  feature_enrollment?: boolean | null;
};

type RemoteFeatureFlag = {
  id: number;
  key: string;
  name?: string | null;
  active: boolean;
  filters?: FeatureFlagFilters | null;
};

type PaginatedFeatureFlagResponse = {
  results?: RemoteFeatureFlag[];
  next?: string | null;
};

type FlagCategory = 'active' | 'partial' | 'inactive';

const localFlagKeys = Object.keys(featureFlagDefaults) as FeatureFlagKey[];
const userTargetPropertyKey = 'distinct_id';

function loadEnvFile(filePath: string): Record<string, string> {
  if (!existsSync(filePath)) {
    return {};
  }

  const values: Record<string, string> = {};
  const content = readFileSync(filePath, 'utf8');

  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    const separatorIndex = trimmed.indexOf('=');

    if (separatorIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed
      .slice(separatorIndex + 1)
      .trim()
      .replace(/^["']|["']$/g, '');

    values[key] = value;
  }

  return values;
}

function readEnv(): Record<string, string | undefined> {
  return {
    ...loadEnvFile('.env'),
    ...loadEnvFile('.env.local'),
    ...process.env,
  };
}

const env = readEnv();

function isLocalFlagKey(value: string): value is FeatureFlagKey {
  return localFlagKeys.includes(value as FeatureFlagKey);
}

function requireLocalFlagKey(value: string | undefined): FeatureFlagKey {
  if (!value) {
    throw new Error(`Missing feature flag key. Available keys: ${localFlagKeys.join(', ')}`);
  }

  if (!isLocalFlagKey(value)) {
    throw new Error(`Unknown feature flag "${value}". Available keys: ${localFlagKeys.join(', ')}`);
  }

  return value;
}

function normalizeApiHost(rawHost: string | undefined): string {
  const host = rawHost?.trim() || 'https://us.posthog.com';

  try {
    const url = new URL(host);

    if (url.hostname === 'us.i.posthog.com') {
      url.hostname = 'us.posthog.com';
    } else if (url.hostname === 'eu.i.posthog.com') {
      url.hostname = 'eu.posthog.com';
    }

    return url.toString().replace(/\/$/, '');
  } catch {
    return 'https://us.posthog.com';
  }
}

function requirePostHogConfig(): {
  apiHost: string;
  personalApiKey: string;
  projectId: string;
} {
  const personalApiKey = env.POSTHOG_PERSONAL_API_KEY?.trim();
  const projectId = env.POSTHOG_PROJECT_ID?.trim();

  if (!personalApiKey) {
    throw new Error('POSTHOG_PERSONAL_API_KEY is required for feature flag management commands.');
  }

  if (!projectId) {
    throw new Error('POSTHOG_PROJECT_ID is required for feature flag management commands.');
  }

  return {
    apiHost: normalizeApiHost(env.POSTHOG_API_HOST ?? env.POSTHOG_HOST),
    personalApiKey,
    projectId,
  };
}

function buildProjectUrl(path: string): string {
  const config = requirePostHogConfig();
  return `${config.apiHost}/api/projects/${encodeURIComponent(config.projectId)}${path}`;
}

async function posthogRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const config = requirePostHogConfig();
  const headers = new Headers(init?.headers);
  headers.set('authorization', `Bearer ${config.personalApiKey}`);
  headers.set('accept', 'application/json');

  if (init?.body && !headers.has('content-type')) {
    headers.set('content-type', 'application/json');
  }

  const response = await fetch(buildProjectUrl(path), {
    ...init,
    headers,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`PostHog API ${response.status}: ${text || response.statusText}`);
  }

  return (await response.json()) as T;
}

function coerceFeatureFlags(payload: unknown): RemoteFeatureFlag[] {
  if (Array.isArray(payload)) {
    return payload.filter(isRemoteFeatureFlag);
  }

  if (isJsonObject(payload) && Array.isArray(payload.results)) {
    return payload.results.filter(isRemoteFeatureFlag);
  }

  return [];
}

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isRemoteFeatureFlag(value: unknown): value is RemoteFeatureFlag {
  return (
    isJsonObject(value) &&
    typeof value.id === 'number' &&
    typeof value.key === 'string' &&
    typeof value.active === 'boolean'
  );
}

async function fetchRemoteFlags(): Promise<RemoteFeatureFlag[]> {
  const flags: RemoteFeatureFlag[] = [];
  let path = '/feature_flags/?limit=100';

  for (;;) {
    const payload = await posthogRequest<PaginatedFeatureFlagResponse | RemoteFeatureFlag[]>(path);
    flags.push(...coerceFeatureFlags(payload));

    if (!isJsonObject(payload) || typeof payload.next !== 'string' || !payload.next) {
      break;
    }

    const nextUrl = new URL(payload.next);
    path = `${nextUrl.pathname.replace(/^\/api\/projects\/[^/]+/, '')}${nextUrl.search}`;
  }

  return flags;
}

async function getRemoteFlag(key: FeatureFlagKey): Promise<RemoteFeatureFlag | null> {
  const search = new URLSearchParams({ search: key, limit: '100' });
  const payload = await posthogRequest<PaginatedFeatureFlagResponse | RemoteFeatureFlag[]>(
    `/feature_flags/?${search.toString()}`,
  );
  const flags = coerceFeatureFlags(payload);
  return flags.find((flag) => flag.key === key) ?? null;
}

function getGroups(flag: RemoteFeatureFlag): FeatureFlagGroup[] {
  return flag.filters?.groups ?? [];
}

function categorizeFlag(flag: RemoteFeatureFlag | null): FlagCategory {
  if (!flag || !flag.active) {
    return 'inactive';
  }

  const groups = getGroups(flag);

  if (groups.length === 0) {
    return 'inactive';
  }

  const hasFullOpenRollout = groups.some((group) => {
    const rollout = group.rollout_percentage ?? 0;
    const properties = group.properties ?? [];
    return rollout >= 100 && properties.length === 0;
  });

  return hasFullOpenRollout ? 'active' : 'partial';
}

function describeFlag(flag: RemoteFeatureFlag | null): string {
  if (!flag) {
    return 'not created in PostHog';
  }

  const groups = getGroups(flag);

  if (!flag.active) {
    return 'inactive in PostHog';
  }

  if (groups.length === 0) {
    return 'active=true but no rollout groups';
  }

  const groupDescriptions = groups.map((group, index) => {
    const rollout = group.rollout_percentage ?? 0;
    const propertyCount = group.properties?.length ?? 0;
    return `group ${index + 1}: ${rollout}% rollout, ${propertyCount} properties`;
  });

  return groupDescriptions.join('; ');
}

function buildFullRolloutFilters(existing?: FeatureFlagFilters | null): FeatureFlagFilters {
  return {
    ...(existing ?? {}),
    groups: [
      {
        properties: [],
        rollout_percentage: 100,
      },
    ],
  };
}

async function createRemoteFlag(
  key: FeatureFlagKey,
  rolloutPercentage: number,
): Promise<RemoteFeatureFlag> {
  return await posthogRequest<RemoteFeatureFlag>('/feature_flags/', {
    method: 'POST',
    body: JSON.stringify({
      key,
      name: key,
      active: true,
      filters: {
        groups: [
          {
            properties: [],
            rollout_percentage: rolloutPercentage,
          },
        ],
      },
    }),
  });
}

async function patchRemoteFlag(
  flag: RemoteFeatureFlag,
  body: Partial<Pick<RemoteFeatureFlag, 'active' | 'filters' | 'name'>>,
): Promise<RemoteFeatureFlag> {
  return await posthogRequest<RemoteFeatureFlag>(`/feature_flags/${flag.id}/`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

function parseRollout(args: string[]): number {
  const rolloutIndex = args.indexOf('--rollout');

  if (rolloutIndex === -1) {
    return 100;
  }

  const value = Number(args[rolloutIndex + 1]);

  if (!Number.isFinite(value) || value < 0 || value > 100) {
    throw new Error('--rollout must be a number from 0 to 100.');
  }

  return value;
}

function parseUserIds(args: string[]): string[] {
  return args
    .flatMap((value) => value.split(','))
    .map((value) => value.trim())
    .filter((value) => value.length > 0);
}

function getExistingTargetedUserIds(groups: FeatureFlagGroup[]): string[] {
  const ids = new Set<string>();

  for (const group of groups) {
    for (const property of group.properties ?? []) {
      if (
        property.key === userTargetPropertyKey &&
        property.type === 'person' &&
        property.operator === 'exact'
      ) {
        if (Array.isArray(property.value)) {
          for (const value of property.value) {
            if (typeof value === 'string' && value.trim()) {
              ids.add(value.trim());
            }
          }
        } else if (typeof property.value === 'string' && property.value.trim()) {
          ids.add(property.value.trim());
        }
      }
    }
  }

  return Array.from(ids);
}

function buildUserTargetingFilters(
  flag: RemoteFeatureFlag | null,
  userIds: string[],
): FeatureFlagFilters {
  const existingFilters = flag?.filters ?? {};
  const existingGroups = existingFilters.groups ?? [];
  const mergedUserIds = Array.from(
    new Set([...getExistingTargetedUserIds(existingGroups), ...userIds]),
  );

  return {
    ...existingFilters,
    groups: [
      {
        properties: [
          {
            key: userTargetPropertyKey,
            type: 'person',
            operator: 'exact',
            value: mergedUserIds,
          },
        ],
        rollout_percentage: 100,
      },
    ],
  };
}

function printUsage(): void {
  console.log(`Usage:
  bun run flags:list
  bun run flags:status
  bun run flags:enable <flagKey> [--rollout 100]
  bun run flags:disable <flagKey>
  bun run flags:add-users <flagKey> <userId[,userId...] ...>

Available local feature flags:
${localFlagKeys.map((key) => `  - ${key} (default: ${featureFlagDefaults[key]})`).join('\n')}`);
}

function printList(): void {
  console.log('Available feature flags from @car/shared:');

  for (const key of localFlagKeys) {
    console.log(`- ${key} (fallback default: ${featureFlagDefaults[key]})`);
  }

  console.log('');
  console.log('Enable a flag for everyone:');
  console.log('  bun run flags:enable freeDriverRidePosting');
  console.log('');
  console.log('Enable a flag for selected users only:');
  console.log('  bun run flags:add-users freeDriverRidePosting user_123 user_456');
  console.log('');
  console.log('Check rollout state:');
  console.log('  bun run flags:status');
}

async function printStatus(): Promise<void> {
  const remoteFlags = await fetchRemoteFlags();
  const remoteByKey = new Map(remoteFlags.map((flag) => [flag.key, flag]));

  console.log('Feature flag status:');

  for (const key of localFlagKeys) {
    const flag = remoteByKey.get(key) ?? null;
    const category = categorizeFlag(flag);
    console.log(`- ${key}: ${category} (${describeFlag(flag)})`);
  }
}

async function enableFlag(key: FeatureFlagKey, rolloutPercentage: number): Promise<void> {
  const existing = await getRemoteFlag(key);

  if (!existing) {
    const created = await createRemoteFlag(key, rolloutPercentage);
    console.log(`Created and enabled ${created.key} at ${rolloutPercentage}% rollout.`);
    return;
  }

  const filters =
    rolloutPercentage >= 100
      ? buildFullRolloutFilters(existing.filters)
      : {
          ...(existing.filters ?? {}),
          groups: [
            {
              properties: [],
              rollout_percentage: rolloutPercentage,
            },
          ],
        };

  await patchRemoteFlag(existing, {
    active: true,
    filters,
  });

  console.log(`Enabled ${key} at ${rolloutPercentage}% rollout.`);
}

async function disableFlag(key: FeatureFlagKey): Promise<void> {
  const existing = await getRemoteFlag(key);

  if (!existing) {
    console.log(`${key} is not created in PostHog; it is effectively inactive.`);
    return;
  }

  await patchRemoteFlag(existing, { active: false });
  console.log(`Disabled ${key}.`);
}

async function addUsers(key: FeatureFlagKey, userIds: string[]): Promise<void> {
  if (userIds.length === 0) {
    throw new Error('Pass at least one user id.');
  }

  const existing = await getRemoteFlag(key);
  const filters = buildUserTargetingFilters(existing, userIds);

  if (!existing) {
    await posthogRequest<RemoteFeatureFlag>('/feature_flags/', {
      method: 'POST',
      body: JSON.stringify({
        key,
        name: key,
        active: true,
        filters,
      }),
    });
  } else {
    await patchRemoteFlag(existing, {
      active: true,
      filters,
    });
  }

  console.log(`Enabled ${key} for user id(s): ${userIds.join(', ')}`);
  console.log(`The flag is now targeted only by ${userTargetPropertyKey} for selected users.`);
}

async function main(): Promise<void> {
  const [command, flagKeyArg, ...restArgs] = process.argv.slice(2);

  switch (command) {
    case undefined:
    case 'help':
    case '--help':
    case '-h':
      printUsage();
      return;
    case 'list':
      printList();
      return;
    case 'status':
      await printStatus();
      return;
    case 'enable':
      await enableFlag(requireLocalFlagKey(flagKeyArg), parseRollout(restArgs));
      return;
    case 'disable':
      await disableFlag(requireLocalFlagKey(flagKeyArg));
      return;
    case 'add-users':
      await addUsers(requireLocalFlagKey(flagKeyArg), parseUserIds(restArgs));
      return;
    default:
      throw new Error(`Unknown command "${command}". Run bun run flags:help.`);
  }
}

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
