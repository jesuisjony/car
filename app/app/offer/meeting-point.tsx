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

export default function OfferMeetingPointScreen(): JSX.Element {
  const router = useRouter();
  const [meetingPoint, setMeetingPoint] = useState('');

  return (
    <OfferScreen
      footer={
        <OfferButton
          disabled={meetingPoint.trim().length < 5}
          onPress={() => router.push('/offer/pickup-review')}
        >
          Continuar
        </OfferButton>
      }
    >
      <OfferHeader stepText="Paso 8 de 9" onBackPress={() => router.back()} />
      <OfferProgressBar step={8} total={9} />
      <OfferTitleBlock
        title="¿Dónde te encuentran?"
        subtitle="Describí el punto de encuentro para que los pasajeros lleguen sin problemas."
      />
      <OfferInput
        value={meetingPoint}
        onChangeText={setMeetingPoint}
        autoCapitalize="words"
        placeholder="Ej: Shell de Av. Libertador y Callao"
        multiline
      />
    </OfferScreen>
  );
}
