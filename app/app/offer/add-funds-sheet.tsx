import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import {
  OfferBottomSheet,
  OfferButton,
  OfferCard,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';
import { tDynamic } from '../../src/i18n';
import { useCarBooleanFeatureFlag } from '../../src/lib/analytics';

const serviceFeeLabel = 'ARS 1.200';

export default function OfferAddFundsSheetScreen(): JSX.Element {
  const router = useRouter();
  const freeDriverTripPosting = useCarBooleanFeatureFlag('freeDriverTripPosting');

  return (
    <OfferBottomSheet
      title={
        freeDriverTripPosting ? tDynamic('offer.freePublishing') : tDynamic('payments.addFunds')
      }
      description={
        freeDriverTripPosting
          ? tDynamic('offer.freePublishingDescription')
          : tDynamic('offer.serviceFeeRequiredDescription')
      }
      footer={
        <OfferButton
          onPress={() =>
            freeDriverTripPosting ? router.replace('/offer/pickup-review') : router.back()
          }
        >
          {freeDriverTripPosting
            ? tDynamic('common.continue')
            : tDynamic('payments.payWithBalance')}
        </OfferButton>
      }
    >
      <OfferCard style={styles.card}>
        <Text style={styles.label}>{tDynamic('offer.serviceFee').toUpperCase()}</Text>
        <View style={styles.feeRow}>
          <Text style={[styles.amount, freeDriverTripPosting ? styles.freeAmount : null]}>
            {serviceFeeLabel}
          </Text>
          {freeDriverTripPosting ? (
            <View style={styles.freePill}>
              <Text style={styles.freePillText}>{tDynamic('common.free')}</Text>
            </View>
          ) : null}
        </View>
        {freeDriverTripPosting ? (
          <Text style={styles.helperText}>{tDynamic('offer.futureServiceFeeNotice')}</Text>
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
