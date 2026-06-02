import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import {
  OfferButton,
  OfferCard,
  OfferHeader,
  OfferScreen,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';
import { tDynamic } from '../../src/i18n';
import { useDriverUpcoming } from '../../src/lib/driver';

export default function OfferStartTripDetailScreen(): JSX.Element {
  const router = useRouter();
  const { data } = useDriverUpcoming();
  const trip = data?.items[0];

  return (
    <OfferScreen
      scroll
      footer={
        <View style={{ gap: 12 }}>
          <OfferButton onPress={() => router.push('/offer/rating')}>
            {tDynamic('trips.finishTrip')}
          </OfferButton>
          <OfferButton variant="secondary" onPress={() => router.back()}>
            {tDynamic('trips.reportProblem')}
          </OfferButton>
        </View>
      }
    >
      <OfferHeader onBackPress={() => router.back()} stepText={tDynamic('trips.inProgress')} />

      <OfferCard style={{ gap: 12 }}>
        <View
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Text
            style={{
              color: offerColors.primary,
              fontFamily: 'PlusJakartaSans-Black',
              fontSize: 18,
              lineHeight: 23,
            }}
          >
            {trip?.origin ?? tDynamic('offer.origin')} →{' '}
            {trip?.destination ?? tDynamic('offer.destination')}
          </Text>
        </View>
        <View style={{ height: 1, backgroundColor: offerColors.border }} />
        <View style={{ gap: 4 }}>
          {[
            `${tDynamic('offer.departure')}: ${trip?.departureTime ?? '-'} · ${tDynamic('trips.estimatedArrival')}: ${trip?.arrivalTime ?? '-'}`,
            `${tDynamic('trips.passengers')}: ${trip?.availableSeats ?? 0} ${tDynamic('request.confirmed').toLowerCase()}`,
          ].map((line) => (
            <Text
              key={line}
              style={{
                color: offerColors.secondary,
                fontFamily: 'PlusJakartaSans-Regular',
                fontSize: 14,
                lineHeight: 20,
              }}
            >
              {line}
            </Text>
          ))}
        </View>
      </OfferCard>
    </OfferScreen>
  );
}
