import { useRouter } from 'expo-router';

import {
  OfferBottomSheet,
  OfferButton,
  OfferInput,
} from '../../src/components/offer/PaperOfferFlow';
import { useOfferStep } from '../../src/hooks/useFlowStep';

export default function OfferStopScreen(): JSX.Element {
  const router = useRouter();
  useOfferStep('stop');

  return (
    <OfferBottomSheet
      title="Configura una parada"
      description="Agregá una parada intermedia para ampliar el alcance del viaje."
      footer={<OfferButton onPress={() => router.push('/offer/schedule')}>Continuar</OfferButton>}
    >
      <OfferInput value="" onChangeText={() => undefined} placeholder="Ej: Recoleta" />
    </OfferBottomSheet>
  );
}
