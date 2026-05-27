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

import { featureFlagDefaults, type BooleanFeatureFlagKey } from '@car/shared';

type PrimitiveProperty = string | number | boolean | null;

type AnalyticsProperties = Record<string, PrimitiveProperty | undefined>;
type AnalyticsEnvironment = 'development' | 'production';

function toBoolean(value: string | undefined, fallback: boolean): boolean {
  if (!value) {
    return fallback;
  }

  return value === 'true' || value === '1';
}

function resolveAnalyticsEnvironment(value: string | undefined): AnalyticsEnvironment {
  if (value === 'development' || value === 'production') {
    return value;
  }

  return process.env.NODE_ENV === 'production' ? 'production' : 'development';
}

const posthogKey = process.env.EXPO_PUBLIC_POSTHOG_KEY ?? '';
const posthogHost = process.env.EXPO_PUBLIC_POSTHOG_HOST ?? 'https://us.i.posthog.com';
const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3007';
const posthogDisabled = toBoolean(process.env.EXPO_PUBLIC_POSTHOG_DISABLED, false) || !posthogKey;
const posthogDebug = toBoolean(process.env.EXPO_PUBLIC_POSTHOG_DEBUG, false);
const analyticsEnvironment = resolveAnalyticsEnvironment(
  process.env.EXPO_PUBLIC_POSTHOG_ENVIRONMENT,
);
const analyticsBaseProperties = {
  environment: analyticsEnvironment,
  service: 'app',
} as const;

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

function registerAnalyticsSuperProperties(): void {
  void posthogClient.register(analyticsBaseProperties);
}

registerAnalyticsSuperProperties();

function withDefinedProperties(
  properties?: AnalyticsProperties,
): Record<string, PrimitiveProperty> {
  // Base properties (environment, service) are already registered as super properties
  // via registerAnalyticsSuperProperties(), so we only include event-specific
  // properties here to avoid sending duplicates on every event.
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
    <View className="flex-1 items-center justify-center bg-cream-50 px-6">
      <Text className="text-base font-semibold text-gray-900">Algo salió mal.</Text>
      <Text className="mt-2 text-center text-sm text-gray-600">
        Cerrá la app y volvé a intentarlo.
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
    registerAnalyticsSuperProperties();
  } catch {
    // noop
  }
}

export function useCarBooleanFeatureFlag(flagKey: BooleanFeatureFlagKey): boolean {
  const remoteValue = useFeatureFlag(flagKey);
  const fallback = featureFlagDefaults[flagKey];

  if (typeof remoteValue === 'boolean') {
    return remoteValue;
  }

  return fallback;
}

export function useCaptureScreen(pathname: string): void {
  const posthog = usePostHog();

  useEffect(() => {
    if (!pathname) {
      return;
    }

    void posthog?.screen(pathname, analyticsBaseProperties);
  }, [pathname, posthog]);
}
