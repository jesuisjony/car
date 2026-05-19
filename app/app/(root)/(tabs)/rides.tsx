import { Text, View } from 'react-native';

import { centsToArs } from '@car/shared';

import { MapPreview } from '../../../src/components/MapPreview';
import { NavigationButton } from '../../../src/components/NavigationButton';
import { useCarBooleanFeatureFlag } from '../../../src/lib/analytics';
import { useNearbyRides } from '../../../src/lib/rides';

export default function RidesTab(): JSX.Element {
  const nearby = useNearbyRides();
  const nearbyInsightsEnabled = useCarBooleanFeatureFlag('enableRidesNearbyInsights');

  return (
    <View testID="rides-screen" className="flex-1 bg-cream-50 p-4">
      <Text testID="rides-screen-title" className="mb-4 text-xl font-bold text-gray-900">
        Buscar viajes
      </Text>
      <View testID="rides-map-container" className="h-64 overflow-hidden rounded-2xl bg-white">
        <MapPreview />
      </View>
      <Text className="mt-3 text-sm text-gray-600">
        Explorá viajes cercanos y abrí la navegación al punto de destino.
      </Text>

      {nearbyInsightsEnabled ? (
        <View className="mt-4 gap-2 rounded-2xl bg-white p-3">
          <Text className="text-sm font-semibold text-gray-900">Viajes cercanos</Text>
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
          {nearby.data?.items.length ? (
            nearby.data.items.slice(0, 3).map((item) => (
              <View
                key={item.id}
                className="gap-2 rounded-xl border border-cream-200 bg-cream-50 p-3"
              >
                <Text testID={`ride-item-${item.id}`} className="text-xs text-gray-700">
                  {item.originCity} a {item.destinationCity} - {centsToArs(item.seatPriceArsCents)}{' '}
                  - {item.distanceMeters}m
                </Text>
                <NavigationButton
                  tripTitle={`Viaje a ${item.destinationCity}`}
                  address={item.destinationCity}
                  destinationLatitude={item.destinationCoords.latitude}
                  destinationLongitude={item.destinationCoords.longitude}
                  originLatitude={item.originCoords?.latitude}
                  originLongitude={item.originCoords?.longitude}
                />
              </View>
            ))
          ) : (
            <Text testID="rides-empty-state" className="text-xs text-gray-500">
              Todavía no encontramos viajes cercanos.
            </Text>
          )}
        </View>
      ) : (
        <View className="mt-4 rounded-2xl bg-white p-3">
          <Text className="text-xs text-gray-500">
            La búsqueda de viajes cercanos está desactivada por ahora.
          </Text>
        </View>
      )}
    </View>
  );
}
