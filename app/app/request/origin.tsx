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

const DEFAULT_CURRENT_CITY = 'Buenos Aires';

export default function RequestOriginScreen(): JSX.Element {
  const router = useRouter();
  const { origin: storedOrigin, destination, setOrigin } = useRequestFormStore();
  const [origin, setOriginLocal] = useState(storedOrigin || DEFAULT_CURRENT_CITY);
  const [hasTyped, setHasTyped] = useState(false);
  const deferredOrigin = useDeferredValue(origin);
  const { data, error, isFetching } = useCitySearch(deferredOrigin, {
    enabled: hasTyped,
  });
  const showSearchResults = hasTyped && origin.trim().length >= 2;
  const cityResults = data?.items ?? [];

  const chooseOrigin = (value: string): void => {
    setOrigin(value);
    router.push('/request/destination');
  };

  const currentCity = storedOrigin || DEFAULT_CURRENT_CITY;

  return (
    <RequestBottomSheetState
      origin={origin || DEFAULT_CURRENT_CITY}
      destination={destination || 'Pinamar'}
      title="Ciudad de origen"
      onClosePress={() => router.back()}
      onOriginPress={() => undefined}
      onDestinationPress={() => router.push('/request/destination')}
      onDatePress={() => router.push('/request/calendar')}
      onSearchPress={() => chooseOrigin(origin)}
    >
      <SheetSearchField
        value={origin}
        onChangeText={(value) => {
          setHasTyped(true);
          setOriginLocal(value);
        }}
        placeholder="Buenos Aires"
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
                onPress={() => chooseOrigin(city.name)}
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
          <SectionLabel>CIUDAD ACTUAL</SectionLabel>
          <View>
            <LocationRow
              title={currentCity}
              subtitle="Tu ciudad actual"
              meta="actual"
              emphasized
              onPress={() => chooseOrigin(currentCity)}
            />
          </View>
        </>
      )}
    </RequestBottomSheetState>
  );
}
