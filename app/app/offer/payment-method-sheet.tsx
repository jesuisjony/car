import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Text, View } from 'react-native';

import {
  OfferBottomSheet,
  OfferButton,
  OfferCard,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';
import { useOfferStep } from '../../src/hooks/useFlowStep';
import { useCarBooleanFeatureFlag } from '../../src/lib/analytics';
import { tDynamic } from '../../src/i18n';

const paymentOptions = [
  { label: tDynamic('payments.addCard'), href: '/offer/add-card-sheet' },
  { label: tDynamic('offer.addPaymentMethod'), href: '/offer/bank-details-sheet' },
] as const;

export default function OfferPaymentMethodSheetScreen(): JSX.Element {
  const router = useRouter();
  const freeDriverRidePosting = useCarBooleanFeatureFlag('freeDriverRidePosting');
  useOfferStep('payment-method-sheet');

  useEffect(() => {
    if (freeDriverRidePosting) {
      router.replace('/offer/pickup-review');
    }
  }, [freeDriverRidePosting, router]);

  if (freeDriverRidePosting) {
    return (
      <OfferBottomSheet
        title={tDynamic('offer.publishTrip')}
        description="No necesitás agregar métodos de pago para publicar este viaje."
        footer={
          <OfferButton onPress={() => router.replace('/offer/pickup-review')}>
            Continuar
          </OfferButton>
        }
      >
        <OfferCard style={{ gap: 8 }}>
          <Text
            style={{
              color: offerColors.secondary,
              fontFamily: 'PlusJakartaSans-Regular',
              fontSize: 13,
              lineHeight: 18,
            }}
          >
            En el futuro, cobrar la tarifa de servicio nos va a ayudar a mantener la app
            funcionando.
          </Text>
        </OfferCard>
      </OfferBottomSheet>
    );
  }

  return (
    <OfferBottomSheet
      title={tDynamic('offer.paymentMethodTitle')}
      description="Elegí tarjeta o cuenta bancaria para continuar."
      footer={
        <OfferButton onPress={() => router.push('/offer/pickup-review')}>
          {tDynamic('common.continue')}
        </OfferButton>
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
