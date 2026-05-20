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

export default function OfferOriginScreen(): JSX.Element {
  const router = useRouter();
  const storedOrigin = useOfferFormStore((state) => state.origin);
  const setStoredOrigin = useOfferFormStore((state) => state.setOrigin);
  const [origin, setOrigin] = useState(storedOrigin);

  const handleContinue = (): void => {
    setStoredOrigin(origin.trim());
    router.push('/offer/destination');
  };

  return (
    <OfferScreen
      footer={
        <OfferButton disabled={origin.trim().length < 3} onPress={handleContinue}>
          Continuar
        </OfferButton>
      }
    >
      <OfferHeader stepText="Paso 1 de 9" onBackPress={() => router.back()} />
      <OfferProgressBar step={1} total={9} />
      <OfferTitleBlock
        title="¿Desde dónde salís?"
        subtitle="Elegí el punto de partida de tu viaje."
      />
      <OfferInput
        value={origin}
        onChangeText={setOrigin}
        autoCapitalize="words"
        placeholder="Ej: Palermo, CABA"
      />
    </OfferScreen>
  );
}
