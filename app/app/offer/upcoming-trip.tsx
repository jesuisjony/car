import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton, SecondaryButton, StatusBadge } from '@car/ui';

import { useDriverUpcoming } from '../../src/lib/driver';

export default function OfferUpcomingTripScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data } = useDriverUpcoming();
  const trip = data?.items[0];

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
        <StatusBadge status="PENDIENTE" />
      </View>

      <View style={{ gap: 8 }}>
        <Text
          className="text-[28px] font-black text-primary-600"
          style={{
            fontFamily: 'PlusJakartaSans-Black',
            fontVariationSettings: "'wght' 900",
            lineHeight: 34,
          }}
        >
          {trip?.origin ?? 'Origen'} → {trip?.destination ?? 'Destino'}
        </Text>
        <Text
          className="text-[15px] text-warm-600"
          style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
        >
          {trip?.date ?? '—'} · {trip?.departureTime ?? '—'} · {trip?.availableSeats ?? 0} asientos
          disponibles
        </Text>
      </View>

      <View className="rounded-2xl border border-warm-200 bg-white p-4" style={{ gap: 12 }}>
        <Text
          className="text-sm font-black tracking-widest text-gray-500"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          PASAJEROS
        </Text>
        <Text className="text-base text-warm-600" style={{ fontFamily: 'PlusJakartaSans-Regular' }}>
          Todavía no hay solicitudes.
        </Text>
      </View>

      <View style={{ gap: 12 }}>
        <PrimaryButton label="Iniciar viaje" onPress={() => router.push('/offer/start-trip')} />
        <SecondaryButton label="Cancelar viaje" onPress={() => router.back()} />
      </View>
    </ScrollView>
  );
}
