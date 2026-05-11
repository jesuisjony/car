import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton, SecondaryButton } from '@car/ui';

export default function OfferStartTripDetailScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      className="flex-1 bg-cream-50"
      contentContainerStyle={{
        paddingTop: insets.top + 24,
        paddingBottom: Math.max(insets.bottom, 16) + 32,
        paddingHorizontal: 24,
        gap: 24,
      }}
    >
      <View className="flex-row items-center justify-between">
        <Text
          className="text-[22px] text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          onPress={() => router.back()}
        >
          ‹
        </Text>
        <Text
          className="text-[15px] font-black text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          Viaje en curso
        </Text>
      </View>

      <View className="rounded-2xl border border-warm-200 bg-white p-4" style={{ gap: 12 }}>
        <View className="flex-row items-center justify-between">
          <Text
            className="text-lg font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            Buenos Aires → Pinamar
          </Text>
        </View>
        <View className="h-px bg-warm-200" />
        <View style={{ gap: 4 }}>
          <Text className="text-sm text-warm-600" style={{ fontFamily: 'PlusJakartaSans-Regular' }}>
            Salida: 08:30 · Llegada estimada: 12:30
          </Text>
          <Text className="text-sm text-warm-600" style={{ fontFamily: 'PlusJakartaSans-Regular' }}>
            Pasajeros: 2 confirmados
          </Text>
        </View>
      </View>

      <View style={{ gap: 12 }}>
        <PrimaryButton label="Finalizar viaje" onPress={() => router.push('/offer/rating')} />
        <SecondaryButton label="Reportar problema" onPress={() => router.back()} />
      </View>
    </ScrollView>
  );
}
