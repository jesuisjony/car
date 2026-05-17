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

export default function RequestOriginScreen(): JSX.Element {
  const router = useRouter();
  const { origin: storedOrigin, destination, setOrigin } = useRequestFormStore();
  const [origin, setOriginLocal] = useState(storedOrigin || 'Buenos Aires');

  const chooseOrigin = (value: string): void => {
    setOrigin(value);
    router.push('/request/destination');
  };

  return (
    <RequestBottomSheetState
      origin={origin || 'Buenos Aires'}
      destination={destination || 'Pinamar'}
      title="Ciudad de origen"
      onClosePress={() => router.push('/request')}
      onOriginPress={() => undefined}
      onDestinationPress={() => router.push('/request/destination')}
      onDatePress={() => router.push('/request/calendar')}
      onSearchPress={() => chooseOrigin(origin)}
    >
      <SheetSearchField value={origin} onChangeText={setOriginLocal} placeholder="Buenos Aires" />

      <SectionLabel>RECIENTES</SectionLabel>
      <View>
        <LocationRow
          title="Palermo"
          subtitle="Plaza Italia"
          meta="actual"
          emphasized
          onPress={() => chooseOrigin('Palermo')}
        />
        <LocationRow
          title="Belgrano"
          subtitle="Av. Cabildo y Juramento"
          meta="2,1 km"
          onPress={() => chooseOrigin('Belgrano')}
        />
      </View>

      <SectionLabel>CERCA</SectionLabel>
      <View>
        <LocationRow
          title="Recoleta"
          subtitle="Facultad de Derecho"
          meta="1,4 km"
          onPress={() => chooseOrigin('Recoleta')}
        />
        <LocationRow
          title="Villa Crespo"
          subtitle="Corrientes y Scalabrini Ortiz"
          meta="2,8 km"
          onPress={() => chooseOrigin('Villa Crespo')}
        />
      </View>

      <KeyboardPlaceholder />
    </RequestBottomSheetState>
  );
}
