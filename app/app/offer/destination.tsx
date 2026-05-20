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
import { useOfferFormStore } from '../../src/store/offerForm';

export default function OfferDestinationScreen(): JSX.Element {
  const router = useRouter();
  const storedDestination = useOfferFormStore((state) => state.destination);
  const setStoredDestination = useOfferFormStore((state) => state.setDestination);
  const [destination, setDestination] = useState(storedDestination);

  const handleContinue = (): void => {
    setStoredDestination(destination.trim());
    router.push('/offer/stops');
  };

  return (
    <OfferScreen
      footer={
        <OfferButton disabled={destination.trim().length < 3} onPress={handleContinue}>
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
