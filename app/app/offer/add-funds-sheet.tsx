import { useRouter } from 'expo-router';

import {
  OfferBottomSheet,
  OfferButton,
  OfferCard,
  OfferTitleBlock,
} from '../../src/components/offer/PaperOfferFlow';

export default function OfferAddFundsSheetScreen(): JSX.Element {
  const router = useRouter();

  return (
    <OfferBottomSheet
      title="Agregá saldo"
      description="Para publicar este viaje necesitás cubrir una tarifa de servicio con tarjeta."
      footer={
        <OfferButton onPress={() => router.push('/offer/payment-method-sheet')}>
          Pagar con saldo
        </OfferButton>
      }
    >
      <OfferCard>
        <OfferTitleBlock title="ARS 1.200" subtitle="TARIFA DE SERVICIO" compact />
      </OfferCard>
    </OfferBottomSheet>
  );
}
