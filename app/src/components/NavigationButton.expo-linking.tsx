import { BrandIcon, Icon } from '@car/ui';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, Text, View } from 'react-native';

import { useAppThemeColors } from '../lib/themeColors';
import type { MapNavigationInput, MapProvider } from '../lib/mapNavigation';
import {
  getDefaultMapProviders,
  getMapProviderOption,
  openWithExpoLinking,
} from '../lib/mapNavigation';

type NavigationButtonExpoLinkingProps = MapNavigationInput & {
  className?: string;
  disabled?: boolean;
};

export function NavigationButtonExpoLinking({
  destinationLatitude,
  destinationLongitude,
  address,
  tripTitle,
  originLatitude,
  originLongitude,
  className,
  disabled,
}: NavigationButtonExpoLinkingProps): JSX.Element {
  const colors = useAppThemeColors();
  const [isExpanded, setIsExpanded] = useState(false);
  const [launchingProvider, setLaunchingProvider] = useState<MapProvider | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const rootClassName = useMemo(
    () =>
      ['rounded-2xl border border-primary-200 bg-primary-50 p-3', className]
        .filter(Boolean)
        .join(' '),
    [className],
  );

  const subtitle =
    address ?? `${destinationLatitude.toFixed(5)}, ${destinationLongitude.toFixed(5)}`;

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
      await openWithExpoLinking(payload, provider);
      setIsExpanded(false);
    } catch {
      setErrorMessage('Unable to open maps provider.');
      if (Platform.OS === 'ios' || Platform.OS === 'android') {
        Alert.alert('Navigation failed', 'Unable to open maps provider.');
      }
    } finally {
      setLaunchingProvider(null);
    }
  }

  return (
    <View className={rootClassName}>
      <Pressable
        accessibilityRole="button"
        disabled={Boolean(disabled) || launchingProvider !== null}
        onPress={() => {
          setIsExpanded((current) => !current);
        }}
        className="rounded-2xl border border-primary-100 bg-white px-4 py-3"
      >
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1">
            <Text className="text-caption font-semibold uppercase tracking-wide text-primary-700">
              Open destination (expo-linking)
            </Text>
            <Text className="mt-1 text-sm font-semibold text-gray-800">{tripTitle}</Text>
            <Text numberOfLines={1} className="mt-1 text-xs text-gray-500">
              {subtitle}
            </Text>
          </View>
          <View className="h-11 w-11 items-center justify-center rounded-full bg-primary-100">
            <Icon name="map" size={22} color={colors.positive} strokeWidth={2.25} />
          </View>
        </View>
      </Pressable>

      {errorMessage ? (
        <View className="mt-3 rounded-xl border border-error/30 bg-red-50 px-3 py-2">
          <Text className="text-xs font-medium text-error">{errorMessage}</Text>
        </View>
      ) : null}

      {isExpanded ? (
        <View className="mt-3 gap-2">
          {getDefaultMapProviders().map((provider) => {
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
                className="flex-row items-center justify-between rounded-xl border border-primary-100 bg-white px-3 py-2"
              >
                <View className="flex-row items-center gap-2">
                  <View className="h-8 w-8 items-center justify-center rounded-full bg-primary-100">
                    <BrandIcon name={option.brandIconName} size={22} />
                  </View>
                  <Text className="text-sm font-medium text-gray-700">{option.label}</Text>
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
