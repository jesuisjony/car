import { BrandIcon, Icon } from '@car/ui';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, Text, View } from 'react-native';

import { useAppThemeColors } from '../lib/themeColors';
import type { MapNavigationInput, MapProvider } from '../lib/mapNavigation';
import {
  getDefaultMapProviders,
  getMapProviderOption,
  isNativeMobilePlatform,
  normalizeAppIdentifier,
  openWithExpoLinking,
} from '../lib/mapNavigation';

type NavigationButtonProps = MapNavigationInput & {
  className?: string;
  disabled?: boolean;
};

type MapLinkModule = {
  getApps?: (params: { latitude: number; longitude: number }) => Promise<unknown>;
  showLocation?: (params: Record<string, unknown>) => Promise<void> | void;
};

const PROVIDER_ALIASES: Record<MapProvider, string[]> = {
  google_maps: ['googlemaps', 'googlemapsurl', 'googlemapsdirections', 'googlemapsxcallback'],
  waze: ['waze'],
  apple_maps: ['applemaps', 'maps'],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function getStringProperty(record: Record<string, unknown>, key: string): string | null {
  const value = record[key];
  return typeof value === 'string' ? value : null;
}

function extractDetectedAppIds(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const ids: string[] = [];

  for (const item of value) {
    if (typeof item === 'string') {
      ids.push(item);
      continue;
    }

    if (isRecord(item)) {
      const id = getStringProperty(item, 'id');
      const name = getStringProperty(item, 'name');
      const app = getStringProperty(item, 'app');

      if (id) {
        ids.push(id);
      }
      if (name) {
        ids.push(name);
      }
      if (app) {
        ids.push(app);
      }
    }
  }

  return ids;
}

function supportsProvider(provider: MapProvider, normalizedDetectedIds: Set<string>): boolean {
  const aliases = PROVIDER_ALIASES[provider];

  return aliases.some((alias) => normalizedDetectedIds.has(normalizeAppIdentifier(alias)));
}

export function NavigationButton({
  destinationLatitude,
  destinationLongitude,
  address,
  tripTitle,
  originLatitude,
  originLongitude,
  className,
  disabled,
}: NavigationButtonProps): JSX.Element {
  const colors = useAppThemeColors();
  const [isExpanded, setIsExpanded] = useState(false);
  const [isResolvingOptions, setIsResolvingOptions] = useState(false);
  const [launchingProvider, setLaunchingProvider] = useState<MapProvider | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [providers, setProviders] = useState<MapProvider[]>(getDefaultMapProviders());

  const mapLinkModuleRef = useRef<MapLinkModule | null>(null);

  const loading = isResolvingOptions || launchingProvider !== null;
  const rootClassName = useMemo(
    () =>
      ['rounded-2xl border border-accent-200 bg-cream-50 p-3', className].filter(Boolean).join(' '),
    [className],
  );

  const subtitle =
    address ?? `${destinationLatitude.toFixed(5)}, ${destinationLongitude.toFixed(5)}`;

  async function getMapLinkModule(): Promise<MapLinkModule | null> {
    if (mapLinkModuleRef.current) {
      return mapLinkModuleRef.current;
    }

    try {
      const module = (await import('react-native-map-link')) as unknown as MapLinkModule;
      mapLinkModuleRef.current = module;
      return module;
    } catch {
      return null;
    }
  }

  async function resolveProviders(): Promise<MapProvider[]> {
    const defaultProviders = getDefaultMapProviders();

    if (!isNativeMobilePlatform()) {
      return defaultProviders;
    }

    const module = await getMapLinkModule();
    if (!module?.getApps) {
      return defaultProviders;
    }

    const rawApps = await module.getApps({
      latitude: destinationLatitude,
      longitude: destinationLongitude,
    });

    const detectedIds = extractDetectedAppIds(rawApps).map(normalizeAppIdentifier);
    if (!detectedIds.length) {
      return defaultProviders;
    }

    const normalizedDetectedIds = new Set(detectedIds);
    const filteredProviders = defaultProviders.filter((provider) =>
      supportsProvider(provider, normalizedDetectedIds),
    );

    return filteredProviders.length ? filteredProviders : defaultProviders;
  }

  async function openWithMapLink(provider: MapProvider): Promise<boolean> {
    if (!isNativeMobilePlatform()) {
      return false;
    }

    const module = await getMapLinkModule();
    if (!module?.showLocation) {
      return false;
    }

    const option = getMapProviderOption(provider);

    await module.showLocation({
      latitude: destinationLatitude,
      longitude: destinationLongitude,
      title: tripTitle,
      dialogTitle: 'Open in maps',
      dialogMessage: 'Select navigation app',
      appsWhiteList: [option.mapLinkId],
      app: option.mapLinkId,
      sourceLatitude: originLatitude,
      sourceLongitude: originLongitude,
    });

    return true;
  }

  async function handleExpandPress(): Promise<void> {
    if (disabled || loading) {
      return;
    }

    if (isExpanded) {
      setIsExpanded(false);
      return;
    }

    setErrorMessage(null);
    setIsResolvingOptions(true);

    try {
      const availableProviders = await resolveProviders();
      setProviders(availableProviders);
      setIsExpanded(true);
    } catch {
      setErrorMessage('Could not detect installed map apps. You can still try a provider below.');
      setProviders(getDefaultMapProviders());
      setIsExpanded(true);
    } finally {
      setIsResolvingOptions(false);
    }
  }

  async function handleProviderPress(provider: MapProvider): Promise<void> {
    if (launchingProvider) {
      return;
    }

    setErrorMessage(null);
    setLaunchingProvider(provider);

    const payload: MapNavigationInput = {
      destinationLatitude,
      destinationLongitude,
      address,
      tripTitle,
      originLatitude,
      originLongitude,
    };

    try {
      const openedWithMapLink = await openWithMapLink(provider);
      if (!openedWithMapLink) {
        await openWithExpoLinking(payload, provider);
      }
      setIsExpanded(false);
    } catch {
      try {
        await openWithExpoLinking(payload, provider);
        setIsExpanded(false);
      } catch {
        setErrorMessage('Unable to open navigation app right now. Please try again.');
        if (Platform.OS === 'ios' || Platform.OS === 'android') {
          Alert.alert('Navigation failed', 'Unable to open navigation app right now.');
        }
      }
    } finally {
      setLaunchingProvider(null);
    }
  }

  return (
    <View className={rootClassName}>
      <Pressable
        accessibilityRole="button"
        disabled={Boolean(disabled) || loading}
        onPress={() => {
          void handleExpandPress();
        }}
        className="rounded-2xl border border-accent-100 bg-white px-4 py-3 dark:border-dark-border dark:bg-dark-surface"
      >
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1">
            <Text className="text-caption font-semibold uppercase tracking-wide text-accent-700 dark:text-dark-accent">
              Open destination
            </Text>
            <Text className="mt-1 text-sm font-semibold text-gray-800 dark:text-dark-primary">
              {tripTitle}
            </Text>
            <Text numberOfLines={1} className="mt-1 text-xs text-gray-500 dark:text-dark-secondary">
              {subtitle}
            </Text>
          </View>
          <View className="h-11 w-11 items-center justify-center rounded-full bg-accent-100 dark:bg-dark-muted">
            <Icon name="route" size={22} color={colors.positive} strokeWidth={2.25} />
          </View>
        </View>
      </Pressable>

      {loading ? (
        <View className="mt-3 flex-row items-center gap-2 rounded-xl bg-accent-50 px-3 py-2 dark:bg-dark-muted">
          <ActivityIndicator size="small" color={colors.positive} />
          <Text className="text-xs font-medium text-accent-700 dark:text-dark-accent">
            {isResolvingOptions ? 'Checking available map apps...' : 'Opening navigation app...'}
          </Text>
        </View>
      ) : null}

      {errorMessage ? (
        <View className="mt-3 rounded-xl border border-error/30 bg-red-50 px-3 py-2 dark:border-dark-border dark:bg-dark-surface">
          <Text className="text-xs font-medium text-error dark:text-dark-danger">
            {errorMessage}
          </Text>
        </View>
      ) : null}

      {isExpanded ? (
        <View className="mt-3 gap-2">
          {providers.map((provider) => {
            const option = getMapProviderOption(provider);
            const selected = launchingProvider === provider;

            return (
              <Pressable
                key={provider}
                accessibilityRole="button"
                disabled={Boolean(launchingProvider)}
                onPress={() => {
                  void handleProviderPress(provider);
                }}
                className="flex-row items-center justify-between rounded-xl border border-cream-200 bg-white px-3 py-2 dark:border-dark-border dark:bg-dark-surface"
              >
                <View className="flex-row items-center gap-2">
                  <View className="h-8 w-8 items-center justify-center rounded-full bg-cream-100 dark:bg-dark-muted">
                    <BrandIcon name={option.brandIconName} size={22} />
                  </View>
                  <Text className="text-sm font-medium text-gray-700 dark:text-dark-primary">
                    {option.label}
                  </Text>
                </View>
                {selected ? <ActivityIndicator size="small" color={colors.secondary} /> : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}
