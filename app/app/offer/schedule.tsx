import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OnboardingHeader, OnboardingProgressBar } from '../../src/components/onboarding';

export default function OfferScheduleScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [date] = useState('Hoy');
  const [time] = useState('18:45');

  return (
    <View
      className="flex-1 bg-cream-50 px-6"
      style={{ paddingTop: insets.top + 10, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <OnboardingHeader stepText="Paso 4 de 9" onBackPress={() => router.back()} />
        <OnboardingProgressBar step={4} total={9} />

        <View style={{ gap: 8, marginTop: 16 }}>
          <Text
            className="text-[32px] font-black text-primary-600"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 38,
            }}
          >
            ¿Cuándo salís?
          </Text>
          <Text
            className="text-[15px] text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 23 }}
          >
            Elegí un horario que puedas cumplir. Los pasajeros lo ven antes de solicitar.
          </Text>
        </View>

        <View className="flex-row gap-3">
          <View
            className="flex-1 rounded-2xl border-2 border-primary-600 bg-white px-4 py-4"
            style={{ gap: 4 }}
          >
            <Text
              className="text-xs font-black tracking-widest text-gray-500"
              style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            >
              FECHA
            </Text>
            <Text
              className="text-[17px] font-black text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            >
              {date}
            </Text>
          </View>
          <View
            className="flex-1 rounded-2xl border border-gray-300 bg-white px-4 py-4"
            style={{ gap: 4 }}
          >
            <Text
              className="text-xs font-black tracking-widest text-gray-500"
              style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            >
              HORA
            </Text>
            <Text
              className="text-[17px] font-black text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            >
              {time}
            </Text>
          </View>
        </View>
      </View>

      <View className="flex-1" />

      <Pressable
        onPress={() => router.push('/offer/seats')}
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
