import { useRouter } from 'expo-router';
import { useState } from 'react';

import {
  OfferButton,
  OfferHeader,
  OfferInput,
  OfferProgressBar,
  OfferScreen,
  OfferTitleBlock,
} from '../../src/components/offer/PaperOfferFlow';
import { tDynamic } from '../../src/i18n';

export default function OfferLicensePlateScreen(): JSX.Element {
  const router = useRouter();
  const [plate, setPlate] = useState('');

  return (
    <OfferScreen
      footer={
        <OfferButton
          disabled={plate.trim().length < 3}
          onPress={() => router.push('/offer/vehicle-brand')}
        >
          {tDynamic('common.continue')}
        </OfferButton>
      }
    >
      <OfferHeader
        stepText={tDynamic('offer.stepOf', { step: 3, total: 3 })}
        onBackPress={() => router.back()}
      />
      <OfferProgressBar step={3} total={3} />
      <OfferTitleBlock
        title={tDynamic('offer.licensePlateQuestion')}
        subtitle={tDynamic('offer.licensePlateSubtitle')}
      />
      <OfferInput
        value={plate}
        onChangeText={setPlate}
        autoCapitalize="characters"
        placeholder={tDynamic('offer.licensePlatePlaceholder')}
        textAlign="center"
      />
    </OfferScreen>
  );
}
