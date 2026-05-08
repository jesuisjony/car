import { PostHog } from 'posthog-node';

import {
  featureFlagDefaults,
  isBooleanFeatureFlagKey,
  isVariantFeatureFlagKey,
  type BooleanFeatureFlagKey,
  type FeatureFlagDefaults,
  type FeatureFlagKey,
  type VariantFeatureFlagKey,
} from '@car/shared';

import { env } from '../config/env';

type PrimitiveProperty = string | number | boolean | null;

type AnalyticsProperties = Record<string, PrimitiveProperty | undefined>;

const analyticsEnabled =
  Boolean(env.POSTHOG_KEY) && !env.POSTHOG_DISABLED && env.NODE_ENV !== 'test';

const posthog = analyticsEnabled
  ? new PostHog(env.POSTHOG_KEY!, {
      host: env.POSTHOG_HOST,
      personalApiKey: env.POSTHOG_PERSONAL_API_KEY,
      enableExceptionAutocapture: env.POSTHOG_ENABLE_EXCEPTION_AUTOCAPTURE,
      disableGeoip: true,
    })
  : null;

if (posthog && env.POSTHOG_DEBUG) {
  posthog.debug();
}

if (posthog) {
  posthog.on('error', (error) => {
    console.error('[posthog-node] capture error', error);
  });
}

function withBaseProperties(properties?: AnalyticsProperties): Record<string, PrimitiveProperty> {
  const base: Record<string, PrimitiveProperty> = {
    service: 'api',
    environment: env.NODE_ENV,
  };

  if (!properties) {
    return base;
  }

  for (const [key, value] of Object.entries(properties)) {
    if (value !== undefined) {
      base[key] = value;
    }
  }

  return base;
}

export function captureApiEvent(input: {
  distinctId: string;
  event: string;
  properties?: AnalyticsProperties;
  sendFeatureFlags?: boolean;
}): void {
  if (!posthog) {
    return;
  }

  try {
    posthog.capture({
      distinctId: input.distinctId,
      event: input.event,
      properties: withBaseProperties(input.properties),
      sendFeatureFlags: input.sendFeatureFlags,
    });
  } catch (error) {
    console.error('[posthog-node] event capture failed', error);
  }
}

export function captureApiException(
  error: unknown,
  distinctId: string,
  properties?: AnalyticsProperties,
): void {
  if (!posthog) {
    return;
  }

  const exception = error instanceof Error ? error : new Error(String(error));

  try {
    posthog.captureException(exception, distinctId, withBaseProperties(properties));
  } catch (captureError) {
    console.error('[posthog-node] exception capture failed', captureError);
  }
}

export async function getApiBooleanFeatureFlag(
  flagKey: BooleanFeatureFlagKey,
  distinctId: string,
): Promise<boolean> {
  const fallback = featureFlagDefaults[flagKey];

  if (!posthog) {
    return fallback;
  }

  try {
    const result = await posthog.isFeatureEnabled(flagKey, distinctId);
    return typeof result === 'boolean' ? result : fallback;
  } catch (error) {
    console.error('[posthog-node] boolean flag evaluation failed', error);
    return fallback;
  }
}

export async function getApiVariantFeatureFlag<K extends VariantFeatureFlagKey>(
  flagKey: K,
  distinctId: string,
): Promise<FeatureFlagDefaults[K]> {
  const fallback = featureFlagDefaults[flagKey] as FeatureFlagDefaults[K];

  if (!posthog) {
    return fallback;
  }

  try {
    const result = await posthog.getFeatureFlag(flagKey, distinctId);
    return typeof result === 'string' ? (result as FeatureFlagDefaults[K]) : fallback;
  } catch (error) {
    console.error('[posthog-node] variant flag evaluation failed', error);
    return fallback;
  }
}

export async function getAllApiFeatureFlags(
  distinctId: string,
): Promise<Record<FeatureFlagKey, FeatureFlagDefaults[FeatureFlagKey]>> {
  const flags: Partial<Record<FeatureFlagKey, FeatureFlagDefaults[FeatureFlagKey]>> = {
    ...featureFlagDefaults,
  };

  if (!posthog) {
    return flags as Record<FeatureFlagKey, FeatureFlagDefaults[FeatureFlagKey]>;
  }

  try {
    const resolved = await posthog.getAllFlags(distinctId);

    for (const key of Object.keys(featureFlagDefaults) as FeatureFlagKey[]) {
      const remoteValue = resolved[key];

      if (isBooleanFeatureFlagKey(key) && typeof remoteValue === 'boolean') {
        flags[key] = remoteValue;
      }

      if (isVariantFeatureFlagKey(key) && typeof remoteValue === 'string') {
        flags[key] = remoteValue;
      }
    }
  } catch (error) {
    console.error('[posthog-node] all flags evaluation failed', error);
  }

  return flags as Record<FeatureFlagKey, FeatureFlagDefaults[FeatureFlagKey]>;
}

export async function shutdownAnalytics(): Promise<void> {
  if (!posthog) {
    return;
  }

  try {
    await posthog.shutdown();
  } catch (error) {
    console.error('[posthog-node] shutdown failed', error);
  }
}
