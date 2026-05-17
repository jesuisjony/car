import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  OfferButton,
  OfferHeader,
  OfferInput,
  OfferScreen,
  OfferTitleBlock,
} from '../../src/components/offer/PaperOfferFlow';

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
          Continuar
        </OfferButton>
      }
    >
      <OfferHeader onBackPress={() => router.back()} />
      <OfferTitleBlock title="¿Qué marca es tu vehículo?" compact />
      <OfferInput
        value={brand}
        onChangeText={setBrand}
        autoCapitalize="words"
        placeholder="Ej: Toyota, Volkswagen"
      />
    </OfferScreen>
  );
}
