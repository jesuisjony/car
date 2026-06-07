import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import {
  OfferBottomSheet,
  OfferButton,
  OfferCard,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';
import { useOfferStep } from '../../src/hooks/useFlowStep';
import { useCarBooleanFeatureFlag } from '../../src/lib/analytics';
import { formatCurrentCurrencyAmount } from '../../src/lib/priceFormat';
import { tDynamic } from '../../src/i18n';

const paymentOptions = [
  { label: tDynamic('payments.addCard'), href: '/offer/add-card-sheet' },
  { label: tDynamic('offer.addPaymentMethod'), href: '/offer/bank-details-sheet' },
] as const;

export default function OfferPaymentMethodSheetScreen(): JSX.Element {
  const router = useRouter();
  const freeDriverTripPosting = useCarBooleanFeatureFlag('freeDriverTripPosting');
  const serviceFeeLabel = formatCurrentCurrencyAmount('ARS', '1200');
  useOfferStep('payment-method-sheet');

  if (freeDriverTripPosting) {
    return (
      <OfferBottomSheet
        title={tDynamic('offer.freePublishing')}
        description={tDynamic('offer.freePublishingDescription')}
        footer={
          <OfferButton onPress={() => router.replace('/offer/pickup-review')}>
            {tDynamic('common.continue')}
          </OfferButton>
        }
      >
        <OfferCard style={{ gap: 10 }}>
          <Text
            style={{
              color: offerColors.tertiary,
              fontFamily: 'PlusJakartaSans-Black',
              fontSize: 11,
              fontWeight: '900',
              letterSpacing: 0.8,
              lineHeight: 15,
            }}
          >
            {tDynamic('offer.serviceFee').toUpperCase()}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <Text
              style={{
                color: offerColors.tertiary,
                fontFamily: 'PlusJakartaSans-Black',
                fontSize: 28,
                fontWeight: '900',
                lineHeight: 34,
                textDecorationLine: 'line-through',
                textDecorationStyle: 'solid',
              }}
            >
              {serviceFeeLabel}
            </Text>
            <View
              style={{
                borderRadius: 999,
                backgroundColor: offerColors.accent,
                paddingHorizontal: 10,
                paddingVertical: 5,
              }}
            >
              <Text
                style={{
                  color: offerColors.primary,
                  fontFamily: 'PlusJakartaSans-Black',
                  fontSize: 12,
                  fontWeight: '900',
                  lineHeight: 15,
                }}
              >
                {tDynamic('common.free')}
              </Text>
            </View>
          </View>
          <Text
            style={{
              color: offerColors.secondary,
              fontFamily: 'PlusJakartaSans-Regular',
              fontSize: 13,
              lineHeight: 18,
            }}
          >
            {tDynamic('offer.futureServiceFeeNotice')}
          </Text>
        </OfferCard>
      </OfferBottomSheet>
    );
  }

  return (
    <OfferBottomSheet
      title={tDynamic('offer.paymentMethodTitle')}
      description={tDynamic('offer.paymentMethodDescription')}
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
          {tDynamic('offer.addBalanceFromPriceFlow')}
        </Text>
      </OfferCard>
    </OfferBottomSheet>
  );
}
