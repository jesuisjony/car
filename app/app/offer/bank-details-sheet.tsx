import { useRouter } from 'expo-router';

import {
  OfferBottomSheet,
  OfferButton,
  OfferInput,
} from '../../src/components/offer/PaperOfferFlow';
import { tDynamic } from '../../src/i18n';

export default function OfferBankDetailsSheetScreen(): JSX.Element {
  const router = useRouter();

  return (
    <OfferBottomSheet
      title={tDynamic('payments.bankDetails')}
      description={tDynamic('offer.bankDetailsDescription')}
      footer={
        <OfferButton onPress={() => router.back()}>{tDynamic('common.saveAndBack')}</OfferButton>
      }
    >
      <OfferInput
        value=""
        onChangeText={() => undefined}
        placeholder={tDynamic('offer.cbuAlias')}
      />
    </OfferBottomSheet>
  );
}
