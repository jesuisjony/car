import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  OfferButton,
  OfferHeader,
  OfferInput,
  OfferScreen,
  OfferTitleBlock,
} from '../../src/components/offer/PaperOfferFlow';
import { tDynamic } from '../../src/i18n';

export default function OfferVehicleYearScreen(): JSX.Element {
  const router = useRouter();
  const [year, setYear] = useState('');

  return (
    <OfferScreen
      footer={
        <OfferButton
          disabled={year.length !== 4}
          onPress={() => router.push('/offer/vehicle-summary')}
        >
          {tDynamic('common.continue')}
        </OfferButton>
      }
    >
      <OfferHeader onBackPress={() => router.back()} />
      <OfferTitleBlock title={tDynamic('offer.vehicleYearQuestion')} compact />
      <OfferInput
        value={year}
        onChangeText={setYear}
        keyboardType="number-pad"
        placeholder={tDynamic('offer.vehicleYearPlaceholder')}
        maxLength={4}
        textAlign="center"
      />
    </OfferScreen>
  );
}
