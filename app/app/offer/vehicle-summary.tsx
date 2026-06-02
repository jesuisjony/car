import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import {
  OfferButton,
  OfferCard,
  OfferHeader,
  OfferScreen,
  OfferTitleBlock,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';
import { tDynamic } from '../../src/i18n';

export default function OfferVehicleSummaryScreen(): JSX.Element {
  const router = useRouter();

  return (
    <OfferScreen
      footer={
        <OfferButton onPress={() => router.push('/offer/background-check')}>
          {tDynamic('offer.confirmVehicle')}
        </OfferButton>
      }
    >
      <OfferHeader onBackPress={() => router.back()} />
      <OfferTitleBlock
        title={tDynamic('offer.vehicleSummaryTitle')}
        subtitle={tDynamic('offer.vehicleSummarySubtitle')}
        compact
      />

      <OfferCard style={{ gap: 12 }}>
        {[
          { label: tDynamic('offer.vehicleBrand'), value: 'Toyota' },
          { label: tDynamic('offer.vehicleModel'), value: 'Corolla' },
          { label: tDynamic('offer.vehicleYear'), value: '2019' },
          { label: tDynamic('offer.licensePlate'), value: 'ABC 123' },
        ].map((item) => (
          <View key={item.label} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text
              style={{
                color: offerColors.secondary,
                fontFamily: 'PlusJakartaSans-Bold',
                fontSize: 14,
                lineHeight: 18,
              }}
            >
              {item.label}
            </Text>
            <Text
              style={{
                color: offerColors.primary,
                fontFamily: 'PlusJakartaSans-Black',
                fontSize: 16,
                lineHeight: 20,
              }}
            >
              {item.value}
            </Text>
          </View>
        ))}
      </OfferCard>
    </OfferScreen>
  );
}
