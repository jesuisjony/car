import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import {
  OfferButton,
  OfferScreen,
  OfferTitleBlock,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';
import { tDynamic } from '../../src/i18n';

export default function OfferBackgroundCheckScreen(): JSX.Element {
  const router = useRouter();

  return (
    <OfferScreen
      centered
      footer={
        <OfferButton onPress={() => router.push('/offer/review-pending')}>
          {tDynamic('common.understood')}
        </OfferButton>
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
          title={tDynamic('verification.background')}
          subtitle={tDynamic('offer.backgroundCheckSubtitle')}
          compact
        />
      </View>
    </OfferScreen>
  );
}
