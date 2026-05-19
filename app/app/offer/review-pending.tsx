import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import {
  OfferButton,
  OfferScreen,
  OfferTitleBlock,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';

export default function OfferReviewPendingScreen(): JSX.Element {
  const router = useRouter();

  return (
    <OfferScreen
      centered
      footer={
        <OfferButton onPress={() => router.replace('/(root)/(tabs)')}>Volver al inicio</OfferButton>
      }
    >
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
              fontSize: 32,
              lineHeight: 38,
            }}
          >
            Listo
          </Text>
        </View>

        <OfferTitleBlock
          title="En revisión"
          subtitle="Estamos verificando tus documentos. Te avisamos por email cuando todo esté listo para que empieces a ofrecer viajes."
          compact
        />
      </View>
    </OfferScreen>
  );
}
