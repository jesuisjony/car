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

export default function OfferVehicleModelScreen(): JSX.Element {
  const router = useRouter();
  const [model, setModel] = useState('');

  return (
    <OfferScreen
      footer={
        <OfferButton
          disabled={model.trim().length < 2}
          onPress={() => router.push('/offer/vehicle-year')}
        >
          {tDynamic('common.continue')}
        </OfferButton>
      }
    >
      <OfferHeader onBackPress={() => router.back()} />
      <OfferTitleBlock title={tDynamic('offer.vehicleModelQuestion')} compact />
      <OfferInput
        value={model}
        onChangeText={setModel}
        autoCapitalize="words"
        placeholder={tDynamic('offer.vehicleModelPlaceholder')}
      />
    </OfferScreen>
  );
}
