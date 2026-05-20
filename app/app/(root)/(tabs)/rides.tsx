import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TripResultRow } from '../../../src/components/TripResultRow';
import { MapPreview } from '../../../src/components/MapPreview';
import { SelectionChip } from '../../../src/components/request/PaperRequestFlow';
import { useCarBooleanFeatureFlag } from '../../../src/lib/analytics';
import { useNearbyRides } from '../../../src/lib/rides';
import { useCurrentUser } from '../../../src/lib/user';

type ResultsFilter = 'best' | 'price' | 'departure';

function getDepartureTimestamp(departureAt: string): number {
  const timestamp = new Date(departureAt).getTime();
  return Number.isNaN(timestamp) ? Number.MAX_SAFE_INTEGER : timestamp;
}

export default function RidesTab(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: userData } = useCurrentUser();
  const user = userData?.user;
  const nearby = useNearbyRides();
  const nearbyInsightsEnabled = useCarBooleanFeatureFlag('enableRidesNearbyInsights');
  const [selectedFilter, setSelectedFilter] = useState<ResultsFilter>('best');

  const locationLabel = user?.location ?? 'Tu ubicación';

  const sortedRides = useMemo(() => {
    const rides = nearby.data?.items ?? [];
    if (selectedFilter === 'best') {
      return rides;
    }
    return [...rides].sort((left, right) => {
      if (selectedFilter === 'price') {
        return left.seatPriceArsCents - right.seatPriceArsCents;
      }
      return getDepartureTimestamp(left.departureAt) - getDepartureTimestamp(right.departureAt);
    });
  }, [nearby.data?.items, selectedFilter]);

  return (
    <View testID="rides-screen" className="flex-1 bg-cream-50">
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 24,
          paddingBottom: Math.max(insets.bottom, 16) + 100,
          paddingHorizontal: 20,
          gap: 16,
        }}
      >
        <View style={{ gap: 6 }}>
          <Text
            testID="rides-screen-title"
            className="text-[30px] font-black text-primary-600"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 36,
            }}
          >
            Buscar viajes
          </Text>
          <Text
            className="text-base text-gray-600"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
          >
            Viajes saliendo desde {locationLabel} y alrededores.
          </Text>
        </View>

        <View testID="rides-map-container" className="h-48 overflow-hidden rounded-3xl bg-white">
          <MapPreview />
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <SelectionChip
            selected={selectedFilter === 'best'}
            onPress={() => setSelectedFilter('best')}
          >
            Mejor opción
          </SelectionChip>
          <SelectionChip
            selected={selectedFilter === 'price'}
            onPress={() => setSelectedFilter('price')}
          >
            Menor precio
          </SelectionChip>
          <SelectionChip
            selected={selectedFilter === 'departure'}
            onPress={() => setSelectedFilter('departure')}
          >
            Salida cercana
          </SelectionChip>
        </View>

        {nearbyInsightsEnabled ? (
          <View style={{ gap: 12 }}>
            <View className="flex-row items-center justify-between">
              <Text
                className="text-sm font-black uppercase tracking-widest text-gray-500"
                style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
              >
                Viajes cercanos
              </Text>
              {sortedRides.length > 0 ? (
                <Text className="text-xs font-extrabold text-gray-500">
                  {sortedRides.length} resultados
                </Text>
              ) : null}
            </View>

            {nearby.isLoading ? (
              <Text testID="rides-loading-state" className="text-sm text-gray-500">
                Cargando viajes...
              </Text>
            ) : null}

            {nearby.isError ? (
              <Text testID="rides-error-state" className="text-sm text-error">
                No pudimos cargar los viajes.
              </Text>
            ) : null}

            {sortedRides.length > 0 ? (
              <View style={{ gap: 12 }}>
                {sortedRides.map((ride, index) => (
                  <TripResultRow
                    key={ride.id}
                    ride={ride}
                    highlighted={index === 0}
                    selected={false}
                    onPress={() => {
                      router.push(`/request/${ride.id}`);
                    }}
                    onDriverPress={() =>
                      ride.driverId
                        ? router.push(`/profile/public-driver?id=${ride.driverId}`)
                        : undefined
                    }
                  />
                ))}
              </View>
            ) : !nearby.isLoading && !nearby.isError ? (
              <Text testID="rides-empty-state" className="text-xs text-gray-500">
                Todavía no encontramos viajes cercanos.
              </Text>
            ) : null}
          </View>
        ) : (
          <View className="rounded-2xl bg-white p-3">
            <Text className="text-xs text-gray-500">
              La búsqueda de viajes cercanos está desactivada por ahora.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
