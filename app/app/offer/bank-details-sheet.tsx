import { useRouter } from 'expo-router';

import {
  OfferBottomSheet,
  OfferButton,
  OfferInput,
} from '../../src/components/offer/PaperOfferFlow';

export default function OfferBankDetailsSheetScreen(): JSX.Element {
  const router = useRouter();

  return (
    <OfferBottomSheet
      title="Datos bancarios"
      description="Cargá tu CBU o alias para recibir el dinero del viaje."
      footer={
        <OfferButton onPress={() => router.push('/offer/payment-method-sheet')}>
          Guardar y volver
        </OfferButton>
      }
    >
      <OfferInput value="" onChangeText={() => undefined} placeholder="CBU o alias" />
    </OfferBottomSheet>
  );
}
