import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import {
  OfferBottomSheet,
  OfferButton,
  OfferCard,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';
import { useCarBooleanFeatureFlag } from '../../src/lib/analytics';

const serviceFeeLabel = 'ARS 1.200';

export default function OfferAddFundsSheetScreen(): JSX.Element {
  const router = useRouter();
  const freeDriverRidePosting = useCarBooleanFeatureFlag('freeDriverRidePosting');

  return (
    <OfferBottomSheet
      title={freeDriverRidePosting ? 'Publicación gratis' : 'Agregá saldo'}
      description={
        freeDriverRidePosting
          ? 'Podés publicar este viaje sin pagar la tarifa de servicio.'
          : 'Para publicar este viaje necesitás cubrir una tarifa de servicio con tarjeta.'
      }
      footer={
        <OfferButton
          onPress={() =>
            freeDriverRidePosting ? router.replace('/offer/pickup-review') : router.back()
          }
        >
          {freeDriverRidePosting ? 'Continuar' : 'Pagar con saldo'}
        </OfferButton>
      }
    >
      <OfferCard style={styles.card}>
        <Text style={styles.label}>TARIFA DE SERVICIO</Text>
        <View style={styles.feeRow}>
          <Text style={[styles.amount, freeDriverRidePosting ? styles.freeAmount : null]}>
            {serviceFeeLabel}
          </Text>
          {freeDriverRidePosting ? (
            <View style={styles.freePill}>
              <Text style={styles.freePillText}>Gratis</Text>
            </View>
          ) : null}
        </View>
        {freeDriverRidePosting ? (
          <Text style={styles.helperText}>
            En el futuro, cobrar esta tarifa nos va a ayudar a mantener la app funcionando.
          </Text>
        ) : null}
      </OfferCard>
    </OfferBottomSheet>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 10,
  },
  label: {
    color: offerColors.tertiary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.8,
    lineHeight: 15,
  },
  feeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  amount: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 28,
    fontWeight: '900',
    lineHeight: 34,
  },
  freeAmount: {
    color: offerColors.tertiary,
    textDecorationLine: 'line-through',
    textDecorationStyle: 'solid',
  },
  freePill: {
    borderRadius: 999,
    backgroundColor: offerColors.accent,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  freePillText: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 12,
    fontWeight: '900',
    lineHeight: 15,
  },
  helperText: {
    color: offerColors.secondary,
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 13,
    lineHeight: 18,
  },
});
