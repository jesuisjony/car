import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import {
  OfferButton,
  OfferChoice,
  OfferHeader,
  OfferScreen,
  OfferTitleBlock,
} from '../../src/components/offer/PaperOfferFlow';
import { tDynamic } from '../../src/i18n';

type RatingOptionId = 'excellent' | 'good' | 'improve';

export default function OfferRatingScreen(): JSX.Element {
  const router = useRouter();
  const [selected, setSelected] = useState<RatingOptionId>('good');

  const options = [
    {
      id: 'excellent' as const,
      label: tDynamic('rating.excellent'),
      description: tDynamic('offer.ratingExcellentDescription'),
    },
    {
      id: 'good' as const,
      label: tDynamic('rating.good'),
      description: tDynamic('offer.ratingGoodDescription'),
    },
    {
      id: 'improve' as const,
      label: tDynamic('rating.couldImprove'),
      description: tDynamic('offer.ratingImproveDescription'),
    },
  ];

  return (
    <OfferScreen
      footer={
        <OfferButton onPress={() => router.replace('/(root)/(tabs)')}>
          {tDynamic('common.finish')}
        </OfferButton>
      }
    >
      <OfferHeader onBackPress={() => router.back()} />
      <OfferTitleBlock
        title={tDynamic('offer.rateTripQuestion')}
        subtitle={tDynamic('offer.rateTripSubtitle')}
      />

      <View style={{ gap: 12 }}>
        {options.map((opt) => (
          <OfferChoice
            key={opt.id}
            title={opt.label}
            description={opt.description}
            selected={selected === opt.id}
            onPress={() => setSelected(opt.id)}
          />
        ))}
      </View>
    </OfferScreen>
  );
}
