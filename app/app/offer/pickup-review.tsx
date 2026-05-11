import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OnboardingHeader, OnboardingProgressBar } from '../../src/components/onboarding';
import { useOfferFormStore } from '../../src/store/offerForm';

export default function OfferPickupReviewScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { origin, destination, date, time, seats, baggage, price, meetingPoint } =
    useOfferFormStore();

  return (
    <View
      className="flex-1 bg-cream-50 px-6"
      style={{ paddingTop: insets.top + 10, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <OnboardingHeader stepText="Paso 9 de 9" onBackPress={() => router.back()} />
        <OnboardingProgressBar step={9} total={9} />

        <View style={{ gap: 8, marginTop: 16 }}>
          <Text
            className="text-[32px] font-black text-primary-600"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 38,
            }}
          >
            Revisá tu viaje
          </Text>
          <Text
            className="text-[15px] text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 23 }}
          >
            Así lo van a ver los pasajeros.
          </Text>
        </View>

        <View className="rounded-2xl border border-warm-200 bg-white p-4" style={{ gap: 12 }}>
          <View className="flex-row items-center justify-between">
            <Text
              className="text-base font-black text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            >
              {origin || 'Origen'} → {destination || 'Destino'}
            </Text>
            <Text
              className="text-base font-black text-peach-500"
              style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            >
              ARS {price || '0'}
            </Text>
          </View>
          <View className="h-px bg-warm-200" />
          <View style={{ gap: 4 }}>
            <Text
              className="text-sm text-warm-600"
              style={{ fontFamily: 'PlusJakartaSans-Regular' }}
            >
              {date || 'Fecha'} · {time || 'Hora'}
            </Text>
            <Text
              className="text-sm text-warm-600"
              style={{ fontFamily: 'PlusJakartaSans-Regular' }}
            >
              {seats} asiento{seats !== 1 ? 's' : ''} ·{' '}
              {baggage === 'none' ? 'Sin equipaje' : baggage}
            </Text>
            <Text
              className="text-sm text-warm-600"
              style={{ fontFamily: 'PlusJakartaSans-Regular' }}
            >
              Punto: {meetingPoint || 'A definir'}
            </Text>
          </View>
        </View>
      </View>

      <View className="flex-1" />

      <Pressable
        onPress={() => router.replace('/(root)/(tabs)')}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          Publicar viaje
        </Text>
      </Pressable>
    </View>
  );
}
