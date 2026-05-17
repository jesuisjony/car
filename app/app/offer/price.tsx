import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import {
  OfferButton,
  OfferInput,
  OfferHeader,
  OfferProgressBar,
  OfferScreen,
  OfferTitleBlock,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';

export default function OfferPriceScreen(): JSX.Element {
  const router = useRouter();
  const [price, setPrice] = useState('');

  return (
    <OfferScreen
      footer={
        <OfferButton
          disabled={price.trim().length === 0}
          onPress={() => router.push('/offer/baggage')}
        >
          Continuar
        </OfferButton>
      }
    >
      <OfferHeader stepText="Paso 6 de 9" onBackPress={() => router.back()} />
      <OfferProgressBar step={6} total={9} />
      <OfferTitleBlock
        title="¿Cuánto querés cobrar?"
        subtitle="El precio es por pasajero. Te recomendamos algo justo para el trayecto."
      />

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Text
          style={{
            color: offerColors.primary,
            fontFamily: 'PlusJakartaSans-Black',
            fontSize: 17,
            lineHeight: 22,
          }}
        >
          ARS
        </Text>
        <View style={{ flex: 1 }}>
          <OfferInput
            value={price}
            onChangeText={setPrice}
            keyboardType="number-pad"
            placeholder="0"
          />
        </View>
      </View>
    </OfferScreen>
  );
}
