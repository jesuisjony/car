import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import {
  OfferButton,
  OfferCard,
  OfferHeader,
  OfferScreen,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';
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
          <OfferButton onPress={() => router.push('/offer/rating')}>Finalizar viaje</OfferButton>
          <OfferButton variant="secondary" onPress={() => router.back()}>
            Reportar problema
          </OfferButton>
        </View>
      }
    >
      <OfferHeader onBackPress={() => router.back()} stepText="Viaje en curso" />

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
            {trip?.origin ?? 'Origen'} → {trip?.destination ?? 'Destino'}
          </Text>
        </View>
        <View style={{ height: 1, backgroundColor: offerColors.border }} />
        <View style={{ gap: 4 }}>
          {[
            `Salida: ${trip?.departureTime ?? '-'} · Llegada estimada: ${trip?.arrivalTime ?? '-'}`,
            `Pasajeros: ${trip?.availableSeats ?? 0} confirmados`,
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
