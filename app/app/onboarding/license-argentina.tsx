import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OnboardingHeader, OnboardingProgressBar } from '../../src/components/onboarding';

type OptionId = 'license' | 'other';

export default function LicenseArgentinaScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<OptionId>('license');

  return (
    <View
      className="flex-1 bg-cream-50 dark:bg-dark-bg px-6"
      style={{ paddingTop: insets.top + 10, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <OnboardingHeader stepText="Paso 1 de 6" onBackPress={() => router.back()} />
        <OnboardingProgressBar step={1} total={6} />

        <View style={{ gap: 8, marginTop: 16 }}>
          <Text
            className="text-3xl font-black text-primary-600 dark:text-dark-primary"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 36,
            }}
          >
            ¿Tenés licencia de conducir argentina a mano?
          </Text>
          <Text
            className="text-body text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 23 }}
          >
            Si la tenés, usala para verificarte más rápido como conductor.
          </Text>
        </View>

        <View style={{ gap: 12 }}>
          <Pressable
            onPress={() => setSelected('license')}
            className={`h-[72px] flex-row items-center justify-between rounded-xl px-3 ${
              selected === 'license'
                ? 'border-2 border-primary bg-white dark:bg-dark-surface'
                : 'border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface'
            }`}
          >
            <View style={{ gap: 4 }}>
              <Text
                className="text-base font-black text-primary-600 dark:text-dark-primary"
                style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
              >
                Sí, tengo licencia argentina
              </Text>
              <Text
                className="text-small text-gray-600 dark:text-dark-secondary"
                style={{ fontFamily: 'PlusJakartaSans-Regular' }}
              >
                Usar licencia de conducir
              </Text>
            </View>
            <View
              className={`size-[22px] rounded-full ${selected === 'license' ? 'bg-primary' : 'border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-surface'}`}
              style={{ width: 22, height: 22 }}
            />
          </Pressable>

          <Pressable
            onPress={() => setSelected('other')}
            className={`h-[72px] flex-row items-center justify-between rounded-xl px-3 ${
              selected === 'other'
                ? 'border-2 border-primary bg-white dark:bg-dark-surface'
                : 'border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface'
            }`}
          >
            <View style={{ gap: 4 }}>
              <Text
                className="text-base font-black text-primary-600 dark:text-dark-primary"
                style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
              >
                No, usar otro documento
              </Text>
              <Text
                className="text-small text-gray-600 dark:text-dark-secondary"
                style={{ fontFamily: 'PlusJakartaSans-Regular' }}
              >
                DNI argentino o pasaporte
              </Text>
            </View>
            <View
              className={`size-[22px] rounded-full ${selected === 'other' ? 'bg-primary' : 'border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-surface'}`}
              style={{ width: 22, height: 22 }}
            />
          </Pressable>
        </View>
      </View>

      <View className="flex-1" />

      <Pressable
        onPress={() => {
          if (selected === 'license') {
            router.push('/onboarding/license-document');
          } else {
            router.push('/onboarding/id-country');
          }
        }}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          Continuar
        </Text>
      </Pressable>
    </View>
  );
}
