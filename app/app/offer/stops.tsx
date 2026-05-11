import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OnboardingHeader, OnboardingProgressBar } from '../../src/components/onboarding';

export default function OfferStopsScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [stops, setStops] = useState<string[]>([]);

  return (
    <View
      className="flex-1 bg-cream-50 px-6"
      style={{ paddingTop: insets.top + 10, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <OnboardingHeader stepText="Paso 3 de 9" onBackPress={() => router.back()} />
        <OnboardingProgressBar step={3} total={9} />

        <View style={{ gap: 8, marginTop: 16 }}>
          <Text
            className="text-[32px] font-black text-primary-600"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 38,
            }}
          >
            ¿Hacés paradas?
          </Text>
          <Text
            className="text-[15px] text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 23 }}
          >
            Agregá paradas intermedias para que más pasajeros encuentren tu viaje.
          </Text>
        </View>

        <View style={{ gap: 12 }}>
          {stops.map((stop, i) => (
            <View
              key={i}
              className="h-14 flex-row items-center rounded-xl border border-warm-200 bg-white px-4"
            >
              <Text
                className="text-base font-bold text-primary-600"
                style={{ fontFamily: 'PlusJakartaSans-Bold' }}
              >
                {i + 1}. {stop}
              </Text>
            </View>
          ))}
          <Pressable
            onPress={() => setStops([...stops, `Parada ${stops.length + 1}`])}
            className="h-14 flex-row items-center justify-center rounded-xl border border-dashed border-warm-300"
          >
            <Text
              className="text-base font-bold text-warm-600"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              + Agregar parada
            </Text>
          </Pressable>
        </View>
      </View>

      <View className="flex-1" />

      <Pressable
        onPress={() => router.push('/offer/schedule')}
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
