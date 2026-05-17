import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import {
  OfferButton,
  OfferScreen,
  OfferTitleBlock,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';

export default function OfferBackgroundCheckScreen(): JSX.Element {
  const router = useRouter();

  return (
    <OfferScreen
      centered
      footer={
        <OfferButton onPress={() => router.push('/offer/review-pending')}>Entendido</OfferButton>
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
            ID
          </Text>
        </View>

        <OfferTitleBlock
          title="Verificación de antecedentes"
          subtitle="Revisamos antecedentes penales para mantener la comunidad segura. Este proceso puede tardar hasta 48 horas."
          compact
        />
      </View>
    </OfferScreen>
  );
}
