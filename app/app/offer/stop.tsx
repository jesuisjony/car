import { useRouter } from 'expo-router';

import {
  OfferBottomSheet,
  OfferButton,
  OfferInput,
} from '../../src/components/offer/PaperOfferFlow';
import { useOfferStep } from '../../src/hooks/useFlowStep';
import { tDynamic } from '../../src/i18n';

export default function OfferStopScreen(): JSX.Element {
  const router = useRouter();
  useOfferStep('stop');

  return (
    <OfferBottomSheet
      title={tDynamic('offer.configureStop')}
      description={tDynamic('offer.configureStopDescription')}
      footer={
        <OfferButton onPress={() => router.push('/offer/schedule')}>
          {tDynamic('common.continue')}
        </OfferButton>
      }
    >
      <OfferInput
        value=""
        onChangeText={() => undefined}
        placeholder={tDynamic('offer.stopPlaceholder')}
      />
    </OfferBottomSheet>
  );
}
