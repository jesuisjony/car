import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  OfferButton,
  OfferHeader,
  OfferInput,
  OfferScreen,
  OfferTitleBlock,
} from '../../src/components/offer/PaperOfferFlow';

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
          Continuar
        </OfferButton>
      }
    >
      <OfferHeader onBackPress={() => router.back()} />
      <OfferTitleBlock title="¿De qué año es?" compact />
      <OfferInput
        value={year}
        onChangeText={setYear}
        keyboardType="number-pad"
        placeholder="Ej: 2019"
        maxLength={4}
        textAlign="center"
      />
    </OfferScreen>
  );
}
