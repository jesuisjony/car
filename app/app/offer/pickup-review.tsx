import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import {
  OfferButton,
  OfferCard,
  OfferHeader,
  OfferProgressBar,
  OfferScreen,
  OfferTitleBlock,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';
import { useOfferFormStore } from '../../src/store/offerForm';

export default function OfferPickupReviewScreen(): JSX.Element {
  const router = useRouter();
  const { origin, destination, date, time, seats, baggage, price, meetingPoint } =
    useOfferFormStore();

  return (
    <OfferScreen
      footer={
        <OfferButton onPress={() => router.replace('/(root)/(tabs)')}>Publicar viaje</OfferButton>
      }
    >
      <OfferHeader stepText="Paso 9 de 9" onBackPress={() => router.back()} />
      <OfferProgressBar step={9} total={9} />
      <OfferTitleBlock title="Revisá tu viaje" subtitle="Así lo van a ver los pasajeros." />

      <OfferCard style={{ gap: 12 }}>
        <View
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Text
            style={{
              color: offerColors.primary,
              flex: 1,
              fontFamily: 'PlusJakartaSans-Black',
              fontSize: 16,
              lineHeight: 20,
            }}
          >
            {origin || 'Origen'} → {destination || 'Destino'}
          </Text>
          <Text
            style={{
              color: offerColors.primary,
              fontFamily: 'PlusJakartaSans-Black',
              fontSize: 16,
              lineHeight: 20,
            }}
          >
            ARS {price || '0'}
          </Text>
        </View>
        <View style={{ height: 1, backgroundColor: offerColors.border }} />
        <View style={{ gap: 4 }}>
          {[
            `${date || 'Fecha'} · ${time || 'Hora'}`,
            `${seats} asiento${seats !== 1 ? 's' : ''} · ${
              baggage === 'none' ? 'Sin equipaje' : baggage
            }`,
            `Punto: ${meetingPoint || 'A definir'}`,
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
