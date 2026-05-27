import { useLocalSearchParams, useRouter } from 'expo-router';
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
import { useDriverUpcoming } from '../../src/lib/driver';

export default function OfferUpcomingTripScreen(): JSX.Element {
  const router = useRouter();
  const { tripId } = useLocalSearchParams<{ tripId?: string }>();
  const { data } = useDriverUpcoming();
  const trip =
    data?.items.find((item) => item.id === tripId) ??
    data?.items.find((item) => (item.pendingRequestCount ?? 0) > 0) ??
    data?.items[0];
  const pendingRequests = trip?.pendingRequests ?? [];

  return (
    <OfferScreen
      scroll
      footer={
        <View style={{ gap: 12 }}>
          <OfferButton onPress={() => router.push('/offer/start-trip')}>
            {tDynamic('trips.startTrip')}
          </OfferButton>
          <OfferButton variant="secondary" onPress={() => router.back()}>
            {tDynamic('trips.cancelTrip')}
          </OfferButton>
        </View>
      }
    >
      <OfferHeader onBackPress={() => router.back()} stepText={tDynamic('verification.pending')} />

      <OfferTitleBlock
        title={`${trip?.origin ?? tDynamic('offer.origin')} → ${trip?.destination ?? tDynamic('offer.destination')}`}
        subtitle={`${trip?.date ?? '-'} · ${trip?.departureTime ?? '-'} · ${tDynamic('trips.seatsAvailable', { count: trip?.availableSeats ?? 0 })}`}
        compact
      />

      <OfferCard style={{ gap: 12 }}>
        <Text
          style={{
            color: offerColors.secondary,
            fontFamily: 'PlusJakartaSans-Black',
            fontSize: 12,
            letterSpacing: 1.2,
            lineHeight: 16,
          }}
        >
          {tDynamic('trips.passengers')}
        </Text>
        {pendingRequests.length > 0 ? (
          pendingRequests.map((request) => (
            <View
              key={request.id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                borderRadius: 18,
                backgroundColor: offerColors.subtle,
                padding: 14,
              }}
            >
              <View style={{ flex: 1, gap: 3 }}>
                <Text
                  numberOfLines={1}
                  style={{
                    color: offerColors.primary,
                    fontFamily: 'PlusJakartaSans-Bold',
                    fontSize: 15,
                    lineHeight: 20,
                  }}
                >
                  {request.passengerName}
                </Text>
                <Text
                  numberOfLines={1}
                  style={{
                    color: offerColors.secondary,
                    fontFamily: 'PlusJakartaSans-Regular',
                    fontSize: 13,
                    lineHeight: 18,
                  }}
                >
                  {tDynamic('trips.seatsToConfirm', { count: request.seatsReserved })}
                </Text>
              </View>
              <View
                style={{
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: offerColors.action,
                }}
              >
                <Text
                  style={{
                    color: offerColors.surface,
                    fontFamily: 'PlusJakartaSans-Black',
                    fontSize: 13,
                    lineHeight: 17,
                  }}
                >
                  {request.passengerInitials}
                </Text>
              </View>
            </View>
          ))
        ) : (
          <Text
            style={{
              color: offerColors.secondary,
              fontFamily: 'PlusJakartaSans-Regular',
              fontSize: 16,
              lineHeight: 22,
            }}
          >
            {tDynamic('offer.noPendingRequests')}
          </Text>
        )}
      </OfferCard>
    </OfferScreen>
  );
}
