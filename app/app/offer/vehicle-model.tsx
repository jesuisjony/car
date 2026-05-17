import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  OfferButton,
  OfferHeader,
  OfferInput,
  OfferScreen,
  OfferTitleBlock,
} from '../../src/components/offer/PaperOfferFlow';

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
          Continuar
        </OfferButton>
      }
    >
      <OfferHeader onBackPress={() => router.back()} />
      <OfferTitleBlock title="¿Qué modelo es?" compact />
      <OfferInput
        value={model}
        onChangeText={setModel}
        autoCapitalize="words"
        placeholder="Ej: Corolla, Gol"
      />
    </OfferScreen>
  );
}
