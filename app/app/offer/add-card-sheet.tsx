import { useRouter } from 'expo-router';

import {
  OfferBottomSheet,
  OfferButton,
  OfferInput,
} from '../../src/components/offer/PaperOfferFlow';
import { tDynamic } from '../../src/i18n';

export default function OfferAddCardSheetScreen(): JSX.Element {
  const router = useRouter();

  return (
    <OfferBottomSheet
      title={tDynamic('payments.addCard')}
      description={tDynamic('offer.addCardDescription')}
      footer={
        <OfferButton onPress={() => router.back()}>{tDynamic('common.saveAndBack')}</OfferButton>
      }
    >
      <OfferInput
        value=""
        onChangeText={() => undefined}
        placeholder={tDynamic('payments.cardNumber')}
      />
      <OfferInput
        value=""
        onChangeText={() => undefined}
        placeholder={tDynamic('payments.expiryShort')}
      />
    </OfferBottomSheet>
  );
}
