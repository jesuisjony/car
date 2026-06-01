import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { TripPreferences } from '@car/shared';

import { AppHeader } from '../../src/components/AppHeader';
import { useQueryClient } from '@tanstack/react-query';

import { apiRequest } from '../../src/lib/api';
import { useCurrentUser } from '../../src/lib/user';
import {
  TripPreferenceIcon,
  tripPreferenceItems,
  type TripPreferenceKey,
} from '../../src/components/TripPreferenceIcons';
import { tDynamic } from '../../src/i18n';
import { useAppThemeColors } from '../../src/lib/themeColors';

type LuggageSize = 'small' | 'medium' | 'large';

const defaultTripPreferences: TripPreferences = {
  smoking: true,
  children: true,
  pets: true,
};

export default function ProfileLuggagePreferencesScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useAppThemeColors();
  const queryClient = useQueryClient();
  const { data: userData } = useCurrentUser();
  const user = userData?.user;
  const [small, setSmall] = useState(0);
  const [medium, setMedium] = useState(0);
  const [large, setLarge] = useState(0);
  const [tripPreferences, setTripPreferences] = useState<TripPreferences>(defaultTripPreferences);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.driverPreferences) {
      return;
    }

    setSmall(user.driverPreferences.defaultLuggageCapacity.small);
    setMedium(user.driverPreferences.defaultLuggageCapacity.medium);
    setLarge(user.driverPreferences.defaultLuggageCapacity.large);
    setTripPreferences(user.driverPreferences.defaultTripPreferences ?? defaultTripPreferences);
  }, [user]);

  const changeCount = (size: LuggageSize, delta: number): void => {
    if (size === 'small') {
      setSmall((current) => Math.max(0, Math.min(20, current + delta)));
      return;
    }

    if (size === 'medium') {
      setMedium((current) => Math.max(0, Math.min(20, current + delta)));
      return;
    }

    setLarge((current) => Math.max(0, Math.min(20, current + delta)));
  };

  const togglePreference = (key: TripPreferenceKey): void => {
    setTripPreferences((current) => ({
      ...current,
      [key]: !current[key],
    }));
  };

  const savePreferences = async (): Promise<void> => {
    setIsSaving(true);
    setErrorMessage(null);

    try {
      await apiRequest('/users/me/driver-preferences', {
        method: 'PATCH',
        body: JSON.stringify({
          defaultLuggageCapacity: {
            small,
            medium,
            large,
          },
          defaultTripPreferences: tripPreferences,
        }),
      });

      await queryClient.invalidateQueries({ queryKey: ['users', 'me'] });
      router.back();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo guardar.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View
      className="flex-1 bg-cream-50 dark:bg-dark-bg px-6"
      style={{ paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <AppHeader onBackPress={() => router.back()} />

        <View style={{ gap: 8 }}>
          <Text
            className="text-3xl font-black text-primary-600 dark:text-dark-primary"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 36,
            }}
          >
            Equipaje por defecto
          </Text>
          <Text
            className="text-body text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 23 }}
          >
            {tDynamic('profile.defaultLuggageSubtitle')}
          </Text>
        </View>

        <View
          className="rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface p-4"
          style={{ gap: 16 }}
        >
          <LuggageCounterRow
            label="Equipaje chico"
            description={tDynamic('offer.backpackDesc')}
            value={small}
            onDecrease={() => changeCount('small', -1)}
            onIncrease={() => changeCount('small', 1)}
          />
          <LuggageCounterRow
            label="Equipaje mediano"
            description="Valijas de cabina"
            value={medium}
            onDecrease={() => changeCount('medium', -1)}
            onIncrease={() => changeCount('medium', 1)}
          />
          <LuggageCounterRow
            label="Equipaje grande"
            description={tDynamic('offer.largeSuitcaseDesc')}
            value={large}
            onDecrease={() => changeCount('large', -1)}
            onIncrease={() => changeCount('large', 1)}
          />
        </View>

        <View
          className="rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface p-4"
          style={{ gap: 14 }}
        >
          <View style={{ gap: 4 }}>
            <Text
              className="text-base font-black text-primary-600 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            >
              {tDynamic('tripPreferences.title')}
            </Text>
            <Text
              className="text-small text-gray-600 dark:text-dark-secondary"
              style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 18 }}
            >
              {tDynamic('profile.tripPreferencesHelper')}
            </Text>
          </View>

          {tripPreferenceItems.map((item) => {
            const allowed = tripPreferences[item.key];

            return (
              <Pressable
                key={item.key}
                accessibilityRole="switch"
                accessibilityState={{ checked: allowed }}
                onPress={() => togglePreference(item.key)}
                className="flex-row items-center rounded-2xl border border-gray-100 bg-cream-50 p-3 dark:border-dark-border dark:bg-dark-muted"
                style={{ gap: 12 }}
              >
                <TripPreferenceIcon
                  iconName={item.iconName}
                  allowed={allowed}
                  color={colors.primary}
                  disabledColor={colors.tertiary}
                  backgroundColor={colors.muted}
                  borderColor={colors.border}
                  size={42}
                />
                <View style={{ flex: 1, gap: 3 }}>
                  <Text
                    className="text-base font-black text-primary-600 dark:text-dark-primary"
                    style={{
                      fontFamily: 'PlusJakartaSans-Black',
                      fontVariationSettings: "'wght' 900",
                    }}
                  >
                    {tDynamic(item.labelKey)}
                  </Text>
                  <Text
                    className="text-small text-gray-600 dark:text-dark-secondary"
                    style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 18 }}
                  >
                    {tDynamic(item.descriptionKey)}
                  </Text>
                </View>
                <Text
                  className="text-xs font-black uppercase text-gray-500 dark:text-dark-tertiary"
                  style={{ fontFamily: 'PlusJakartaSans-Black' }}
                >
                  {tDynamic(allowed ? 'tripPreferences.allowed' : 'tripPreferences.notAllowed')}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {errorMessage ? (
          <Text
            className="text-sm text-error"
            style={{ fontFamily: 'PlusJakartaSans-Bold', lineHeight: 20 }}
          >
            {errorMessage}
          </Text>
        ) : null}
      </View>

      <View className="flex-1" />

      <Pressable
        disabled={isSaving}
        onPress={() => {
          void savePreferences();
        }}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600 disabled:opacity-40"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          {isSaving ? tDynamic('common.saving') : tDynamic('common.save')}
        </Text>
      </Pressable>
    </View>
  );
}

function LuggageCounterRow({
  label,
  description,
  value,
  onDecrease,
  onIncrease,
}: {
  label: string;
  description: string;
  value: number;
  onDecrease: () => void;
  onIncrease: () => void;
}): JSX.Element {
  return (
    <View className="flex-row items-center justify-between" style={{ gap: 16 }}>
      <View style={{ flex: 1, gap: 4 }}>
        <Text
          className="text-base font-black text-primary-600 dark:text-dark-primary"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          {label}
        </Text>
        <Text
          className="text-small text-gray-600 dark:text-dark-secondary"
          style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 18 }}
        >
          {description}
        </Text>
      </View>
      <View className="flex-row items-center gap-3">
        <Pressable
          onPress={onDecrease}
          className="flex size-11 items-center justify-center rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface"
        >
          <Text className="text-2xl font-bold text-primary-600 dark:text-dark-primary">−</Text>
        </Pressable>
        <View className="h-11 min-w-11 items-center justify-center rounded-2xl border border-gray-200 dark:border-dark-border bg-cream-100 px-3">
          <Text
            className="text-center text-xl font-black text-primary-600 dark:text-dark-primary"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 24,
              includeFontPadding: false,
            }}
          >
            {value}
          </Text>
        </View>
        <Pressable
          onPress={onIncrease}
          className="flex size-11 items-center justify-center rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface"
        >
          <Text className="text-2xl font-bold text-primary-600 dark:text-dark-primary">+</Text>
        </Pressable>
      </View>
    </View>
  );
}
