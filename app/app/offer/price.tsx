import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OnboardingHeader, OnboardingProgressBar } from '../../src/components/onboarding';

export default function OfferPriceScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [price, setPrice] = useState('');

  return (
    <View
      className="flex-1 bg-cream-50 px-6"
      style={{ paddingTop: insets.top + 10, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <OnboardingHeader stepText="Paso 6 de 9" onBackPress={() => router.back()} />
        <OnboardingProgressBar step={6} total={9} />

        <View style={{ gap: 8, marginTop: 16 }}>
          <Text
            className="text-[32px] font-black text-primary-600"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 38,
            }}
          >
            ¿Cuánto querés cobrar?
          </Text>
          <Text
            className="text-[15px] text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 23 }}
          >
            El precio es por pasajero. Te recomendamos algo justo para el trayecto.
          </Text>
        </View>

        <View className="flex-row items-center gap-2">
          <Text
            className="text-[17px] font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            ARS
          </Text>
          <TextInput
            value={price}
            onChangeText={setPrice}
            keyboardType="number-pad"
            placeholder="0"
            className="h-[60px] flex-1 rounded-xl border border-primary-600 bg-white px-4 text-2xl font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            placeholderTextColor="#9FAFC5"
          />
        </View>
      </View>

      <View className="flex-1" />

      <Pressable
        disabled={price.trim().length === 0}
        onPress={() => router.push('/offer/baggage')}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600 disabled:opacity-40"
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
