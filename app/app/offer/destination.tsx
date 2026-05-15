import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OnboardingHeader, OnboardingProgressBar } from '../../src/components/onboarding';

export default function OfferDestinationScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [destination, setDestination] = useState('');

  return (
    <View
      className="flex-1 bg-cream-50 px-6"
      style={{ paddingTop: insets.top + 10, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <OnboardingHeader stepText="Paso 2 de 9" onBackPress={() => router.back()} />
        <OnboardingProgressBar step={2} total={9} />

        <View style={{ gap: 8, marginTop: 16 }}>
          <Text
            className="text-[32px] font-black text-primary-600"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 38,
            }}
          >
            ¿A dónde vas?
          </Text>
          <Text
            className="text-[15px] text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 23 }}
          >
            Elegí el destino de tu viaje.
          </Text>
        </View>

        <TextInput
          value={destination}
          onChangeText={setDestination}
          autoCapitalize="words"
          placeholder="Ej: Mar del Plata"
          className="h-[60px] rounded-xl border border-primary-600 bg-white px-4 text-lg font-extrabold text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          placeholderTextColor="#9FAFC5"
        />
      </View>

      <View className="flex-1" />

      <Pressable
        disabled={destination.trim().length < 3}
        onPress={() => router.push('/offer/stops')}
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
