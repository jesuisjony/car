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

export default function OfferVehicleBrandScreen(): JSX.Element {
  const router = useRouter();
  const [brand, setBrand] = useState('');

  return (
    <OfferScreen
      footer={
        <OfferButton
          disabled={brand.trim().length < 2}
          onPress={() => router.push('/offer/vehicle-model')}
        >
          {tDynamic('common.continue')}
        </OfferButton>
      }
    >
      <OfferHeader onBackPress={() => router.back()} />
      <OfferTitleBlock title={tDynamic('offer.vehicleBrandQuestion')} compact />
      <OfferInput
        value={brand}
        onChangeText={setBrand}
        autoCapitalize="words"
        placeholder={tDynamic('offer.vehicleBrandPlaceholder')}
      />
    </OfferScreen>
  );
}
