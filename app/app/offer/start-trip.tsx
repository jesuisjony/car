import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import {
  OfferButton,
  OfferHeader,
  OfferScreen,
  OfferTitleBlock,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';

export default function OfferStartTripScreen(): JSX.Element {
  const router = useRouter();

  return (
    <OfferScreen
      centered
      footer={
        <OfferButton onPress={() => router.push('/offer/start-trip-detail')}>
          Iniciar viaje ahora
        </OfferButton>
      }
    >
      <OfferHeader onBackPress={() => router.back()} />

      <View style={{ alignItems: 'center', gap: 24 }}>
        <View
          style={{
            width: 96,
            height: 96,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 999,
            backgroundColor: offerColors.accent,
            borderWidth: 1,
            borderColor: offerColors.accentBorder,
          }}
        >
          <Text
            style={{
              color: offerColors.primary,
              fontFamily: 'PlusJakartaSans-Black',
              fontSize: 40,
              lineHeight: 44,
            }}
          >
            →
          </Text>
        </View>

        <OfferTitleBlock
          title="¿Empezamos?"
          subtitle="Confirmá que estás en el punto de encuentro y que los pasajeros están listos."
          compact
        />
      </View>
    </OfferScreen>
  );
}
