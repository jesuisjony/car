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
          <OfferButton onPress={() => router.push('/offer/start-trip')}>Iniciar viaje</OfferButton>
          <OfferButton variant="secondary" onPress={() => router.back()}>
            Cancelar viaje
          </OfferButton>
        </View>
      }
    >
      <OfferHeader onBackPress={() => router.back()} stepText="PENDIENTE" />

      <OfferTitleBlock
        title={`${trip?.origin ?? 'Origen'} → ${trip?.destination ?? 'Destino'}`}
        subtitle={`${trip?.date ?? '-'} · ${trip?.departureTime ?? '-'} · ${
          trip?.availableSeats ?? 0
        } asientos disponibles`}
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
          PASAJEROS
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
                  {request.seatsReserved} asiento{request.seatsReserved === 1 ? '' : 's'} por
                  confirmar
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
            Todavía no hay solicitudes.
          </Text>
        )}
      </OfferCard>
    </OfferScreen>
  );
}
