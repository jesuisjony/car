import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FilterChip, TripResultCard } from '@car/ui';

import { apiRequest } from '../../src/lib/api';
import { useRequestFormStore } from '../../src/store/requestForm';
import { useQuery } from '@tanstack/react-query';

export default function RequestResultsScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { origin, destination } = useRequestFormStore();

  const { data } = useQuery({
    queryKey: ['rides', 'list'],
    queryFn: () =>
      apiRequest<{
        items: Array<{
          id: string;
          originCity: string;
          destinationCity: string;
          departureAt: string;
          seatPriceArsCents: number;
        }>;
      }>('/rides'),
  });

  const rides = data?.items ?? [];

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
      {/* Header */}
      <View className="flex-row items-center justify-between">
        <Text
          className="text-[22px] text-gray-800"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          onPress={() => router.push('/request/destination')}
        >
          ‹
        </Text>
        <Text
          className="text-[13px] font-semibold text-gray-500"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          {origin || 'Origen'} → {destination || 'Destino'}
        </Text>
      </View>

      {/* Title */}
      <View style={{ gap: 6 }}>
        <Text
          className="text-3xl font-bold text-gray-800"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          {rides.length} viajes encontrados
        </Text>
        <Text
          className="text-[15px] font-medium text-gray-600"
          style={{ fontFamily: 'PlusJakartaSans-Bold' }}
        >
          Hoy, 1 asiento, ordenados por mejor opción.
        </Text>
      </View>

      {/* Filter chips */}
      <View className="flex-row" style={{ gap: 10 }}>
        <FilterChip label="Mejor opción" active />
        <FilterChip label="Menor precio" />
      </View>

      {/* Results list */}
      <View className="flex-col" style={{ gap: 10 }}>
        {rides.map((ride, index) => (
          <TripResultCard
            key={ride.id}
            departureTime={new Date(ride.departureAt).toLocaleTimeString('es-AR', {
              hour: '2-digit',
              minute: '2-digit',
            })}
            arrivalTime={new Date(
              new Date(ride.departureAt).getTime() + 20 * 60000,
            ).toLocaleTimeString('es-AR', {
              hour: '2-digit',
              minute: '2-digit',
            })}
            duration="20m"
            origin={ride.originCity}
            destination={ride.destinationCity}
            price={`ARS ${(ride.seatPriceArsCents / 100).toLocaleString('es-AR')}`}
            driverName="Conductor"
            rating={4.5}
            seats={2}
            highlighted={index === 0}
            onPress={() => router.push(`/request/${ride.id}`)}
          />
        ))}
        {rides.length === 0 ? (
          <Text
            className="text-center text-base font-medium text-gray-500"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            No se encontraron viajes para esta ruta.
          </Text>
        ) : null}
      </View>
    </ScrollView>
  );
}
