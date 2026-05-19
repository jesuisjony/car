import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import {
  KeyboardPlaceholder,
  LocationRow,
  RequestBottomSheetState,
  SectionLabel,
  SheetSearchField,
} from '../../src/components/request/PaperRequestFlow';
import { useRequestFormStore } from '../../src/store/requestForm';

export default function RequestDestinationScreen(): JSX.Element {
  const router = useRouter();
  const { origin, destination: storedDestination, setDestination } = useRequestFormStore();
  const [destination, setDestinationLocal] = useState(storedDestination || 'Pinamar');

  const chooseDestination = (value: string): void => {
    setDestination(value);
    router.push('/request/results');
  };

  return (
    <RequestBottomSheetState
      origin={origin || 'Buenos Aires'}
      destination={destination || 'Pinamar'}
      title="Ciudad de destino"
      onClosePress={() => router.push('/request')}
      onOriginPress={() => router.push('/request/origin')}
      onDestinationPress={() => undefined}
      onDatePress={() => router.push('/request/calendar')}
      onSearchPress={() => chooseDestination(destination)}
    >
      <SheetSearchField
        value={destination}
        onChangeText={setDestinationLocal}
        placeholder="Pinamar"
      />

      <SectionLabel>RECIENTES</SectionLabel>
      <View>
        <LocationRow
          title="Retiro"
          subtitle="Terminal de ómnibus"
          meta="popular"
          emphasized
          onPress={() => chooseDestination('Retiro')}
        />
        <LocationRow
          title="Aeroparque"
          subtitle="Jorge Newbery"
          meta="18 min"
          onPress={() => chooseDestination('Aeroparque')}
        />
      </View>

      <SectionLabel>DESTINOS SUGERIDOS</SectionLabel>
      <View>
        <LocationRow
          title="Microcentro"
          subtitle="Corrientes y Florida"
          meta="16 min"
          onPress={() => chooseDestination('Microcentro')}
        />
        <LocationRow
          title="Puerto Madero"
          subtitle="Dique 3"
          meta="22 min"
          onPress={() => chooseDestination('Puerto Madero')}
        />
      </View>

      <KeyboardPlaceholder />
    </RequestBottomSheetState>
  );
}
