import { useFeatureFlagEnabled } from '@posthog/react';
import posthog from 'posthog-js';

import { featureFlagDefaults, type BooleanFeatureFlagKey } from '@car/shared';

type PrimitiveProperty = string | number | boolean | null;

type AnalyticsProperties = Record<string, PrimitiveProperty | undefined>;
type AnalyticsEnvironment = 'development' | 'production';

function resolveAnalyticsEnvironment(value: string | undefined): AnalyticsEnvironment {
  if (value === 'development' || value === 'production') {
    return value;
  }

  return import.meta.env.PROD ? 'production' : 'development';
}

const analyticsEnvironment = resolveAnalyticsEnvironment(
  import.meta.env.VITE_PUBLIC_POSTHOG_ENVIRONMENT as string | undefined,
);
const analyticsBaseProperties = {
  environment: analyticsEnvironment,
  service: 'web',
} as const;

function toBoolean(value: string | undefined, fallback: boolean): boolean {
  if (!value) {
    return fallback;
  }

  return value === 'true' || value === '1';
}

function compactProperties(properties?: AnalyticsProperties): Record<string, PrimitiveProperty> {
  // Base properties (environment, service) are already registered as super properties
  // during init, so we only include event-specific properties here to avoid duplication.
  const clean: Record<string, PrimitiveProperty> = {};

  if (!properties) {
    return clean;
  }

  for (const [key, value] of Object.entries(properties)) {
    if (value !== undefined) {
      clean[key] = value;
    }
  }

  return clean;
}

const posthogToken = import.meta.env.VITE_PUBLIC_POSTHOG_TOKEN as string | undefined;
const posthogHost =
  (import.meta.env.VITE_PUBLIC_POSTHOG_HOST as string | undefined) ?? 'https://us.i.posthog.com';
const posthogDisabled = toBoolean(
  import.meta.env.VITE_PUBLIC_POSTHOG_DISABLED as string | undefined,
  false,
);
const posthogDebug = toBoolean(
  import.meta.env.VITE_PUBLIC_POSTHOG_DEBUG as string | undefined,
  false,
);

posthog.init(posthogToken ?? 'phc_disabled', {
  api_host: posthogHost,
  defaults: '2026-01-30',
  autocapture: !posthogDisabled,
  capture_pageview: !posthogDisabled,
  capture_pageleave: !posthogDisabled,
  loaded: (client) => {
    client.register(analyticsBaseProperties);

    if (posthogDisabled || !posthogToken) {
      client.opt_out_capturing();
    }

    if (posthogDebug) {
      client.debug();
    }
  },
});

export { posthog };

export function captureWebEvent(event: string, properties?: AnalyticsProperties): void {
  if (posthogDisabled || !posthogToken) {
    return;
  }

  try {
    posthog.capture(event, compactProperties(properties));
  } catch {
    // noop — analytics must never break user flows (matches API + app layers)
  }
}

export function useCarBooleanFeatureFlag(flagKey: BooleanFeatureFlagKey): boolean {
  const remoteValue = useFeatureFlagEnabled(flagKey);
  const fallback = featureFlagDefaults[flagKey];

  if (typeof remoteValue === 'boolean') {
    return remoteValue;
  }

  return fallback;
}
