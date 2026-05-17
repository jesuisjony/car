import { useRouter } from 'expo-router';

import {
  OfferBottomSheet,
  OfferButton,
  OfferInput,
} from '../../src/components/offer/PaperOfferFlow';

export default function OfferAddCardSheetScreen(): JSX.Element {
  const router = useRouter();

  return (
    <OfferBottomSheet
      title="Agregar tarjeta"
      description="Guardá una tarjeta para cubrir la tarifa de servicio."
      footer={
        <OfferButton onPress={() => router.push('/offer/payment-method-sheet')}>
          Guardar y volver
        </OfferButton>
      }
    >
      <OfferInput value="" onChangeText={() => undefined} placeholder="Número de tarjeta" />
      <OfferInput value="" onChangeText={() => undefined} placeholder="MM/AA" />
    </OfferBottomSheet>
  );
}
