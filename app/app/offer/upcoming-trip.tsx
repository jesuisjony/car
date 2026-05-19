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
import { useDriverUpcoming } from '../../src/lib/driver';

export default function OfferUpcomingTripScreen(): JSX.Element {
  const router = useRouter();
  const { data } = useDriverUpcoming();
  const trip = data?.items[0];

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
      </OfferCard>
    </OfferScreen>
  );
}
