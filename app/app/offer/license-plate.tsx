import { useRouter } from 'expo-router';
import { useState } from 'react';

import {
  OfferButton,
  OfferHeader,
  OfferInput,
  OfferProgressBar,
  OfferScreen,
  OfferTitleBlock,
} from '../../src/components/offer/PaperOfferFlow';

export default function OfferLicensePlateScreen(): JSX.Element {
  const router = useRouter();
  const [plate, setPlate] = useState('');

  return (
    <OfferScreen
      footer={
        <OfferButton
          disabled={plate.trim().length < 3}
          onPress={() => router.push('/offer/vehicle-brand')}
        >
          Continuar
        </OfferButton>
      }
    >
      <OfferHeader stepText="Paso 3 de 3" onBackPress={() => router.back()} />
      <OfferProgressBar step={3} total={3} />
      <OfferTitleBlock
        title="¿Cuál es la patente?"
        subtitle="La patente debe coincidir con el vehículo que vas a usar."
      />
      <OfferInput
        value={plate}
        onChangeText={setPlate}
        autoCapitalize="characters"
        placeholder="Ej: ABC 123"
        textAlign="center"
      />
    </OfferScreen>
  );
}
