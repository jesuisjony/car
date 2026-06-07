import type { ComponentType, PropsWithChildren, ReactNode } from 'react';
import { useEffect } from 'react';
import { Platform, Text, View } from 'react-native';

import { featureFlagDefaults, type BooleanFeatureFlagKey } from '@car/shared';

import { isStaticDemoMode } from './demoMode';

type PrimitiveProperty = string | number | boolean | null;

type AnalyticsProperties = Record<string, PrimitiveProperty | undefined>;
type AnalyticsEnvironment = 'development' | 'production';
type PostHogClient = {
  capture: (event: string, properties?: Record<string, PrimitiveProperty>) => void;
  captureException: (error: Error, properties?: Record<string, PrimitiveProperty>) => void;
  debug: () => void;
  getDistinctId: () => string | undefined;
  getSessionId: () => string | undefined;
  identify: (distinctId: string, properties?: Record<string, PrimitiveProperty>) => void;
  register: (properties: typeof analyticsBaseProperties) => void | Promise<void>;
  reset: () => void;
  screen: (pathname: string, properties?: typeof analyticsBaseProperties) => void | Promise<void>;
};
type PostHogReactNativeModule = {
  default: new (
    key: string,
    options: {
      host: string;
      disabled: boolean;
      addTracingHeaders?: string[];
      errorTracking: {
        autocapture: {
          uncaughtExceptions: boolean;
          unhandledRejections: boolean;
          console: string[];
        };
      };
    },
  ) => PostHogClient;
  PostHogErrorBoundary: ComponentType<{
    fallback: ComponentType;
    children: ReactNode;
  }>;
  PostHogProvider: ComponentType<{ client: PostHogClient; children: ReactNode }>;
  useFeatureFlag: (flagKey: string) => unknown;
  usePostHog: () => PostHogClient | undefined;
};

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
const posthogDisabled =
  isStaticDemoMode() || toBoolean(process.env.EXPO_PUBLIC_POSTHOG_DISABLED, false) || !posthogKey;
const posthogDebug = toBoolean(process.env.EXPO_PUBLIC_POSTHOG_DEBUG, false);
const analyticsEnvironment = resolveAnalyticsEnvironment(
  process.env.EXPO_PUBLIC_POSTHOG_ENVIRONMENT,
);
const analyticsBaseProperties = {
  environment: analyticsEnvironment,
  service: 'app',
} as const;
let posthogClient: PostHogClient | null = null;
let posthogModule: PostHogReactNativeModule | null = null;

function getHostname(value: string): string | null {
  try {
    return new URL(value).hostname;
  } catch {
    return null;
  }
}

const apiHostname = getHostname(apiBaseUrl);

function getPostHogModule(): PostHogReactNativeModule | null {
  if (Platform.OS === 'web') {
    return null;
  }

  if (!posthogModule) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- Keep RN-only PostHog out of the Expo web bundle.
    posthogModule = require('posthog-react-native') as PostHogReactNativeModule;
  }

  return posthogModule;
}

function getPostHogClient(): PostHogClient | null {
  if (Platform.OS === 'web') {
    return null;
  }

  if (!posthogClient) {
    const PostHog = getPostHogModule()?.default;

    if (!PostHog) {
      return null;
    }

    posthogClient = new PostHog(posthogKey || 'phc_disabled', {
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

    void posthogClient.register(analyticsBaseProperties);
  }

  return posthogClient;
}

if (Platform.OS !== 'web') {
  getPostHogClient();
}

function registerAnalyticsSuperProperties(): void {
  const client = getPostHogClient();

  if (client) {
    void client.register(analyticsBaseProperties);
  }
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
    <View className="flex-1 items-center justify-center bg-cream-50 px-6">
      <Text className="text-base font-semibold text-gray-900">Algo salió mal.</Text>
      <Text className="mt-2 text-center text-sm text-gray-600">
        Cerrá la app y volvé a intentarlo.
      </Text>
    </View>
  );
}

export function AppAnalyticsProvider({ children }: PropsWithChildren): JSX.Element {
  const client = getPostHogClient();
  const module = getPostHogModule();

  if (!client || !module) {
    return <>{children}</>;
  }

  const { PostHogErrorBoundary, PostHogProvider } = module;

  return (
    <PostHogProvider client={client}>
      <PostHogErrorBoundary fallback={AnalyticsFallback}>{children}</PostHogErrorBoundary>
    </PostHogProvider>
  );
}

export function captureAnalyticsEvent(event: string, properties?: AnalyticsProperties): void {
  try {
    getPostHogClient()?.capture(event, withDefinedProperties(properties));
  } catch {
    // noop
  }
}

export function getAnalyticsTracingHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};

  try {
    const client = getPostHogClient();
    const distinctId = client?.getDistinctId();
    const sessionId = client?.getSessionId();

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
    const client = getPostHogClient();

    if (!client) {
      return;
    }

    if (error instanceof Error) {
      client.captureException(error, withDefinedProperties(properties));
      return;
    }

    client.capture('$exception', {
      exception_message: String(error),
      ...withDefinedProperties(properties),
    });
  } catch {
    // noop
  }
}

export function identifyAnalyticsUser(distinctId: string, properties?: AnalyticsProperties): void {
  try {
    getPostHogClient()?.identify(distinctId, withDefinedProperties(properties));
  } catch {
    // noop
  }
}

export function resetAnalyticsUser(): void {
  try {
    getPostHogClient()?.reset();
    registerAnalyticsSuperProperties();
  } catch {
    // noop
  }
}

export function useCarBooleanFeatureFlag(flagKey: BooleanFeatureFlagKey): boolean {
  if (isStaticDemoMode() && flagKey === 'freeDriverTripPosting') {
    return true;
  }

  if (Platform.OS === 'web') {
    return featureFlagDefaults[flagKey];
  }

  const remoteValue = getPostHogModule()?.useFeatureFlag(flagKey);
  const fallback = featureFlagDefaults[flagKey];

  if (typeof remoteValue === 'boolean') {
    return remoteValue;
  }

  return fallback;
}

export function useCaptureScreen(pathname: string): void {
  const posthog = Platform.OS === 'web' ? null : getPostHogModule()?.usePostHog();

  useEffect(() => {
    if (!pathname || !posthog) {
      return;
    }

    void posthog.screen(pathname, analyticsBaseProperties);
  }, [pathname, posthog]);
}
