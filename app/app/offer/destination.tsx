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

export default function OfferDestinationScreen(): JSX.Element {
  const router = useRouter();
  const storedDestination = useOfferFormStore((state) => state.destination);
  const setStoredDestination = useOfferFormStore((state) => state.setDestination);
  const [destination, setDestination] = useState(storedDestination);

  const handleContinue = (): void => {
    setStoredDestination(destination.trim());
    router.push('/offer/stops');
  };

  return (
    <OfferScreen
      footer={
        <OfferButton disabled={destination.trim().length < 3} onPress={handleContinue}>
          {tDynamic('common.continue')}
        </OfferButton>
      }
    >
      <OfferHeader
        stepText={tDynamic('offer.stepOf', { step: 2, total: 10 })}
        onBackPress={() => router.back()}
      />
      <OfferProgressBar step={2} total={10} />
      <OfferTitleBlock
        title={tDynamic('offer.destinationQuestion')}
        subtitle={tDynamic('offer.destinationSubtitle')}
      />
      <OfferInput
        value={destination}
        onChangeText={setDestination}
        autoCapitalize="words"
        placeholder={tDynamic('offer.destinationPlaceholder')}
      />
    </OfferScreen>
  );
}
