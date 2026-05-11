import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FilterChip, TripResultCard } from '@car/ui';

export default function RequestResultsScreen(): JSX.Element {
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
      {/* Header */}
      <View className="flex-row items-center justify-between">
        <Text
          className="text-[22px] text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          onPress={() => router.push('/request/destination')}
        >
          ‹
        </Text>
        <Text
          className="text-[13px] font-black text-gray-500"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          Palermo → Retiro
        </Text>
      </View>

      {/* Title */}
      <View style={{ gap: 6 }}>
        <Text
          className="text-3xl font-black text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          3 viajes encontrados
        </Text>
        <Text
          className="text-[15px] font-bold text-warm-600"
          style={{ fontFamily: 'PlusJakartaSans-Bold' }}
        >
          Hoy, 1 asiento, llegan antes de las 19:20.
        </Text>
      </View>

      {/* Filter chips */}
      <View className="flex-row" style={{ gap: 10 }}>
        <FilterChip label="Mejor opción" active />
        <FilterChip label="Menor precio" />
      </View>

      {/* Results list */}
      <View className="flex-col" style={{ gap: 10 }}>
        <TripResultCard
          departureTime="18:45"
          arrivalTime="19:05"
          duration="20m"
          origin="Buenos Aires"
          destination="Pinamar"
          price="ARS 2.500"
          driverName="Cecilia Greirson"
          rating={4.9}
          seats={2}
          tags={[
            { label: 'x 1', variant: 'mint' },
            { label: 'x 2', variant: 'peach' },
            { label: 'x 1', variant: 'cream' },
          ]}
          highlighted
          onPress={() => router.push('/request/demo-trip')}
        />
        <TripResultCard
          departureTime="19:15"
          arrivalTime="19:35"
          duration="20m"
          origin="Palermo"
          destination="Retiro"
          price="ARS 2.200"
          driverName="Manuel Belgrano"
          rating={4.7}
          seats={1}
          onPress={() => router.push('/request/demo-trip')}
        />
        <TripResultCard
          departureTime="20:00"
          arrivalTime="20:25"
          duration="25m"
          origin="Palermo"
          destination="Retiro"
          price="ARS 2.000"
          driverName="Lucia Herrera"
          rating={4.8}
          seats={3}
          onPress={() => router.push('/request/demo-trip')}
        />
      </View>
    </ScrollView>
  );
}
