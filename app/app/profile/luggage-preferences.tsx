import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '../../src/components/AppHeader';
import { useQueryClient } from '@tanstack/react-query';

import { apiRequest } from '../../src/lib/api';
import { useCurrentUser } from '../../src/lib/user';

type LuggageSize = 'small' | 'medium' | 'large';

export default function ProfileLuggagePreferencesScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { data: userData } = useCurrentUser();
  const user = userData?.user;
  const [small, setSmall] = useState(0);
  const [medium, setMedium] = useState(0);
  const [large, setLarge] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.driverPreferences) {
      return;
    }

    setSmall(user.driverPreferences.defaultLuggageCapacity.small);
    setMedium(user.driverPreferences.defaultLuggageCapacity.medium);
    setLarge(user.driverPreferences.defaultLuggageCapacity.large);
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
            Definí cuántas piezas aceptás por viaje. Después podés ajustarlo al publicar.
          </Text>
        </View>

        <View
          className="rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface p-4"
          style={{ gap: 16 }}
        >
          <LuggageCounterRow
            label="Equipaje chico"
            description="Mochilas o bolsos pequeños"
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
            description="Valijas grandes o baúl"
            value={large}
            onDecrease={() => changeCount('large', -1)}
            onIncrease={() => changeCount('large', 1)}
          />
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
          {isSaving ? 'Guardando...' : 'Guardar'}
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
