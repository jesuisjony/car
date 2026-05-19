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

export default function OfferDestinationScreen(): JSX.Element {
  const router = useRouter();
  const [destination, setDestination] = useState('');

  return (
    <OfferScreen
      footer={
        <OfferButton
          disabled={destination.trim().length < 3}
          onPress={() => router.push('/offer/stops')}
        >
          Continuar
        </OfferButton>
      }
    >
      <OfferHeader stepText="Paso 2 de 9" onBackPress={() => router.back()} />
      <OfferProgressBar step={2} total={9} />
      <OfferTitleBlock title="¿A dónde vas?" subtitle="Elegí el destino de tu viaje." />
      <OfferInput
        value={destination}
        onChangeText={setDestination}
        autoCapitalize="words"
        placeholder="Ej: Mar del Plata"
      />
    </OfferScreen>
  );
}
