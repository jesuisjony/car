import { useFeatureFlagEnabled, useFeatureFlagVariantKey } from '@posthog/react';
import posthog from 'posthog-js';

import {
  featureFlagDefaults,
  isBooleanFeatureFlagKey,
  isVariantFeatureFlagKey,
  type BooleanFeatureFlagKey,
  type FeatureFlagDefaults,
  type VariantFeatureFlagKey,
} from '@car/shared';

type PrimitiveProperty = string | number | boolean | null;

type AnalyticsProperties = Record<string, PrimitiveProperty | undefined>;

function toBoolean(value: string | undefined, fallback: boolean): boolean {
  if (!value) {
    return fallback;
  }

  return value === 'true' || value === '1';
}

function compactProperties(properties?: AnalyticsProperties): Record<string, PrimitiveProperty> {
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
  posthog.capture(event, compactProperties(properties));
}

export function useCarBooleanFeatureFlag(flagKey: BooleanFeatureFlagKey): boolean {
  const remoteValue = useFeatureFlagEnabled(flagKey);
  const fallback = featureFlagDefaults[flagKey];

  if (isBooleanFeatureFlagKey(flagKey) && typeof remoteValue === 'boolean') {
    return remoteValue;
  }

  return fallback;
}

export function useCarVariantFeatureFlag<K extends VariantFeatureFlagKey>(
  flagKey: K,
): FeatureFlagDefaults[K] {
  const remoteValue = useFeatureFlagVariantKey(flagKey);
  const fallback = featureFlagDefaults[flagKey] as FeatureFlagDefaults[K];

  if (isVariantFeatureFlagKey(flagKey) && typeof remoteValue === 'string') {
    return remoteValue as FeatureFlagDefaults[K];
  }

  return fallback;
}
