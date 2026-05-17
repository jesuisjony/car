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

export default function OfferOriginScreen(): JSX.Element {
  const router = useRouter();
  const [origin, setOrigin] = useState('');

  return (
    <OfferScreen
      footer={
        <OfferButton
          disabled={origin.trim().length < 3}
          onPress={() => router.push('/offer/destination')}
        >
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
