import { useRouter } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import {
  LocationRow,
  RequestBottomSheetState,
  SectionLabel,
  SheetSearchField,
  requestColors,
} from '../../src/components/request/PaperRequestFlow';
import { useCitySearch } from '../../src/lib/cities';
import { useRequestFormStore } from '../../src/store/requestForm';

const SUGGESTED_DESTINATIONS = ['Santa Fe', 'Mar de Ajo', 'La Plata'];

export default function RequestDestinationScreen(): JSX.Element {
  const router = useRouter();
  const { origin, destination: storedDestination, setDestination } = useRequestFormStore();
  const [destination, setDestinationLocal] = useState(storedDestination || 'Pinamar');
  const [hasTyped, setHasTyped] = useState(false);
  const deferredDestination = useDeferredValue(destination);
  const { data, error, isFetching } = useCitySearch(deferredDestination, {
    enabled: hasTyped,
  });
  const showSearchResults = hasTyped && destination.trim().length >= 2;
  const cityResults = data?.items ?? [];

  const chooseDestination = (value: string): void => {
    setDestination(value);
    router.push('/request/results');
  };

  return (
    <RequestBottomSheetState
      origin={origin || 'Buenos Aires'}
      destination={destination || 'Pinamar'}
      title="Ciudad de destino"
      onClosePress={() => router.back()}
      onOriginPress={() => router.push('/request/origin')}
      onDestinationPress={() => undefined}
      onDatePress={() => router.push('/request/calendar')}
      onSearchPress={() => chooseDestination(destination)}
    >
      <SheetSearchField
        value={destination}
        onChangeText={(value) => {
          setHasTyped(true);
          setDestinationLocal(value);
        }}
        placeholder="Pinamar"
      />

      {showSearchResults ? (
        <>
          <SectionLabel>RESULTADOS</SectionLabel>
          <View>
            {cityResults.map((city) => (
              <LocationRow
                key={city.id}
                title={city.name}
                subtitle={city.admin1Name ?? city.countryCode}
                meta={city.countryCode}
                onPress={() => chooseDestination(city.name)}
              />
            ))}
            {isFetching ? (
              <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                <ActivityIndicator color={requestColors.secondary} />
              </View>
            ) : null}
            {!isFetching && error ? (
              <Text style={{ paddingVertical: 12, color: requestColors.secondary }}>
                No pudimos cargar ciudades. Revisa la conexion con la API.
              </Text>
            ) : null}
            {!isFetching && !error && cityResults.length === 0 ? (
              <Text style={{ paddingVertical: 12, color: requestColors.secondary }}>
                No encontramos ciudades para esa busqueda.
              </Text>
            ) : null}
          </View>
        </>
      ) : (
        <>
          <SectionLabel>SUGERIDAS</SectionLabel>
          <View>
            {SUGGESTED_DESTINATIONS.map((city, index) => (
              <LocationRow
                key={city}
                title={city}
                subtitle="Ciudad disponible en demo"
                meta={index === 0 ? 'popular' : 'ruta demo'}
                emphasized={index === 0}
                onPress={() => chooseDestination(city)}
              />
            ))}
          </View>
        </>
      )}
    </RequestBottomSheetState>
  );
}
