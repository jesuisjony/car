import type { PropsWithChildren } from 'react';
import { useEffect } from 'react';
import {
  PostHogErrorBoundary,
  PostHogProvider,
  useFeatureFlag,
  usePostHog,
} from 'posthog-react-native';
import PostHog from 'posthog-react-native';
import { Text, View } from 'react-native';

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

const posthogKey = process.env.EXPO_PUBLIC_POSTHOG_KEY ?? '';
const posthogHost = process.env.EXPO_PUBLIC_POSTHOG_HOST ?? 'https://us.i.posthog.com';
const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3007';
const posthogDisabled = toBoolean(process.env.EXPO_PUBLIC_POSTHOG_DISABLED, false) || !posthogKey;
const posthogDebug = toBoolean(process.env.EXPO_PUBLIC_POSTHOG_DEBUG, false);

function getHostname(value: string): string | null {
  try {
    return new URL(value).hostname;
  } catch {
    return null;
  }
}

const apiHostname = getHostname(apiBaseUrl);

const posthogClient = new PostHog(posthogKey || 'phc_disabled', {
  host: posthogHost,
  disabled: posthogDisabled,
  addTracingHeaders: apiHostname ? [apiHostname] : undefined,
  errorTracking: {
    autocapture: {
      uncaughtExceptions: true,
      unhandledRejections: true,
      console: [],
    },
  },
});

if (posthogDebug) {
  posthogClient.debug();
}

function withDefinedProperties(
  properties?: AnalyticsProperties,
): Record<string, PrimitiveProperty> {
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

function AnalyticsFallback(): JSX.Element {
  return (
    <View className="flex-1 items-center justify-center bg-white px-6">
      <Text className="text-base font-semibold text-slate-900">Something went wrong.</Text>
      <Text className="mt-2 text-center text-sm text-slate-600">
        Please restart the app and try again.
      </Text>
    </View>
  );
}

export function AppAnalyticsProvider({ children }: PropsWithChildren): JSX.Element {
  return (
    <PostHogProvider client={posthogClient}>
      <PostHogErrorBoundary fallback={AnalyticsFallback}>{children}</PostHogErrorBoundary>
    </PostHogProvider>
  );
}

export function captureAnalyticsEvent(event: string, properties?: AnalyticsProperties): void {
  try {
    posthogClient.capture(event, withDefinedProperties(properties));
  } catch {
    // noop
  }
}

export function getAnalyticsTracingHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};

  try {
    const distinctId = posthogClient.getDistinctId();
    const sessionId = posthogClient.getSessionId();

    if (distinctId) {
      headers['X-POSTHOG-DISTINCT-ID'] = distinctId;
    }

    if (sessionId) {
      headers['X-POSTHOG-SESSION-ID'] = sessionId;
    }
  } catch {
    // noop
  }

  return headers;
}

export function captureAnalyticsException(error: unknown, properties?: AnalyticsProperties): void {
  try {
    if (error instanceof Error) {
      posthogClient.captureException(error, withDefinedProperties(properties));
      return;
    }

    posthogClient.capture('$exception', {
      exception_message: String(error),
      ...withDefinedProperties(properties),
    });
  } catch {
    // noop
  }
}

export function identifyAnalyticsUser(distinctId: string, properties?: AnalyticsProperties): void {
  try {
    posthogClient.identify(distinctId, withDefinedProperties(properties));
  } catch {
    // noop
  }
}

export function resetAnalyticsUser(): void {
  try {
    posthogClient.reset();
  } catch {
    // noop
  }
}

export function useCarBooleanFeatureFlag(flagKey: BooleanFeatureFlagKey): boolean {
  const remoteValue = useFeatureFlag(flagKey);
  const fallback = featureFlagDefaults[flagKey];

  if (isBooleanFeatureFlagKey(flagKey) && typeof remoteValue === 'boolean') {
    return remoteValue;
  }

  return fallback;
}

export function useCarVariantFeatureFlag<K extends VariantFeatureFlagKey>(
  flagKey: K,
): FeatureFlagDefaults[K] {
  const remoteValue = useFeatureFlag(flagKey);
  const fallback = featureFlagDefaults[flagKey] as FeatureFlagDefaults[K];

  if (isVariantFeatureFlagKey(flagKey) && typeof remoteValue === 'string') {
    return remoteValue as FeatureFlagDefaults[K];
  }

  return fallback;
}

export function useCaptureScreen(pathname: string): void {
  const posthog = usePostHog();

  useEffect(() => {
    if (!pathname) {
      return;
    }

    posthog?.screen(pathname);
  }, [pathname, posthog]);
}
