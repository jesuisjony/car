import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { UpcomingTripCard } from '@car/ui';

export default function UpcomingTripsScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const trips = [
    {
      id: 'trip-1',
      origin: 'Buenos Aires',
      destination: 'Pinamar',
      date: 'Sábado 17 de mayo',
      time: '08:30',
      price: 'ARS 18.500',
      status: 'CONFIRMADO' as const,
      driver: 'Manuel Belgrano',
    },
    {
      id: 'trip-2',
      origin: 'Palermo',
      destination: 'Retiro',
      date: 'Hoy',
      time: '18:45',
      price: 'ARS 2.500',
      status: 'PENDIENTE' as const,
      driver: 'Cecilia Greirson',
    },
  ];

  return (
    <ScrollView
      className="flex-1 bg-cream-50"
      contentContainerStyle={{
        paddingTop: insets.top + 24,
        paddingBottom: Math.max(insets.bottom, 16) + 32,
        paddingHorizontal: 24,
        gap: 16,
      }}
    >
      {/* Header */}
      <View className="flex-row items-center justify-between">
        <Text
          className="text-[22px] text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          onPress={() => router.push('/(root)/(tabs)')}
        >
          ‹
        </Text>
        <Text
          className="text-[15px] font-black text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          Próximos viajes
        </Text>
        <View className="w-10" />
      </View>

      <UpcomingTripCard trips={trips} onTripPress={(id) => router.push(`/trips/${id}`)} />
    </ScrollView>
  );
}
