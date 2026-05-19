import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import {
  OfferBottomSheet,
  OfferButton,
  OfferCard,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';
import { useOfferStep } from '../../src/hooks/useFlowStep';

const paymentOptions = [
  { label: 'Agregar tarjeta', href: '/offer/add-card-sheet' },
  { label: 'Cargar datos bancarios', href: '/offer/bank-details-sheet' },
] as const;

export default function OfferPaymentMethodSheetScreen(): JSX.Element {
  const router = useRouter();
  useOfferStep('payment-method-sheet');

  return (
    <OfferBottomSheet
      title="Método para procesar pagos"
      description="Elegí tarjeta o cuenta bancaria para continuar."
      footer={
        <OfferButton onPress={() => router.push('/offer/pickup-review')}>Continuar</OfferButton>
      }
    >
      <OfferCard style={{ gap: 12 }}>
        {paymentOptions.map((option) => (
          <Text
            key={option.label}
            onPress={() => router.push(option.href)}
            style={{
              color: offerColors.primary,
              fontFamily: 'PlusJakartaSans-ExtraBold',
              fontSize: 15,
              lineHeight: 20,
            }}
          >
            {option.label}
          </Text>
        ))}
        <View style={{ height: 1, backgroundColor: offerColors.border }} />
        <Text
          style={{
            color: offerColors.secondary,
            fontFamily: 'PlusJakartaSans-Regular',
            fontSize: 13,
            lineHeight: 18,
          }}
        >
          También podés volver y agregar saldo desde el flujo de precio.
        </Text>
      </OfferCard>
    </OfferBottomSheet>
  );
}
