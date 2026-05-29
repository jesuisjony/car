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
import { useOfferFormStore } from '../../src/store/offerForm';
import { tDynamic } from '../../src/i18n';

export default function OfferOriginScreen(): JSX.Element {
  const router = useRouter();
  const storedOrigin = useOfferFormStore((state) => state.origin);
  const setStoredOrigin = useOfferFormStore((state) => state.setOrigin);
  const [origin, setOrigin] = useState(storedOrigin);

  const handleContinue = (): void => {
    setStoredOrigin(origin.trim());
    router.push('/offer/destination');
  };

  return (
    <OfferScreen
      footer={
        <OfferButton disabled={origin.trim().length < 3} onPress={handleContinue}>
          {tDynamic('common.continue')}
        </OfferButton>
      }
    >
      <OfferHeader
        stepText={tDynamic('offer.stepOf', { step: 1, total: 10 })}
        onBackPress={() => router.back()}
      />
      <OfferProgressBar step={1} total={10} />
      <OfferTitleBlock
        title={tDynamic('offer.originQuestion')}
        subtitle={tDynamic('offer.originSubtitle')}
      />
      <OfferInput
        value={origin}
        onChangeText={setOrigin}
        autoCapitalize="words"
        placeholder={tDynamic('offer.originPlaceholder')}
      />
    </OfferScreen>
  );
}
