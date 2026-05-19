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

type ApiAnalyticsContext = {
  distinctId: string;
  sessionId?: string;
};

const POSTHOG_TRACING_HEADER_MAX_LENGTH = 1000;
const POSTHOG_TRACING_HEADER_CONTROL_CHARS_REGEX = /[\x00-\x1f\x7f-\x9f]/g;
const POSTHOG_DISTINCT_ID_HEADER = 'x-posthog-distinct-id';
const POSTHOG_SESSION_ID_HEADER = 'x-posthog-session-id';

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

function sanitizeTracingHeaderValue(value: string | null): string | undefined {
  if (!value) {
    return undefined;
  }

  const sanitized = value.replace(POSTHOG_TRACING_HEADER_CONTROL_CHARS_REGEX, '').trim();

  if (!sanitized) {
    return undefined;
  }

  return sanitized.length > POSTHOG_TRACING_HEADER_MAX_LENGTH
    ? sanitized.slice(0, POSTHOG_TRACING_HEADER_MAX_LENGTH)
    : sanitized;
}

export function getApiAnalyticsContext(
  request: Request,
  fallbackDistinctId = 'anonymous',
): ApiAnalyticsContext {
  return {
    distinctId:
      sanitizeTracingHeaderValue(request.headers.get(POSTHOG_DISTINCT_ID_HEADER)) ??
      fallbackDistinctId,
    sessionId: sanitizeTracingHeaderValue(request.headers.get(POSTHOG_SESSION_ID_HEADER)),
  };
}

function withBaseProperties(
  properties?: AnalyticsProperties,
  sessionId?: string,
): Record<string, PrimitiveProperty> {
  const base: Record<string, PrimitiveProperty> = {
    service: 'api',
    environment: env.NODE_ENV,
  };

  if (sessionId) {
    base.$session_id = sessionId;
  }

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
  sessionId?: string;
  sendFeatureFlags?: boolean;
}): void {
  if (!posthog) {
    return;
  }

  try {
    posthog.capture({
      distinctId: input.distinctId,
      event: input.event,
      properties: withBaseProperties(input.properties, input.sessionId),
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
  sessionId?: string,
): void {
  if (!posthog) {
    return;
  }

  const exception = error instanceof Error ? error : new Error(String(error));

  try {
    posthog.captureException(exception, distinctId, withBaseProperties(properties, sessionId));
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
        flags[key] = remoteValue as FeatureFlagDefaults[typeof key];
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
