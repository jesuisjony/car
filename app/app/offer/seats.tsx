import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import {
  OfferButton,
  OfferCard,
  OfferHeader,
  OfferProgressBar,
  OfferScreen,
  OfferTitleBlock,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';

export default function OfferSeatsScreen(): JSX.Element {
  const router = useRouter();
  const [seats, setSeats] = useState(2);

  return (
    <OfferScreen
      footer={<OfferButton onPress={() => router.push('/offer/price')}>Continuar</OfferButton>}
    >
      <OfferHeader stepText="Paso 5 de 9" onBackPress={() => router.back()} />
      <OfferProgressBar step={5} total={9} />
      <OfferTitleBlock
        title="¿Cuántos asientos ofrecés?"
        subtitle="Contá el asiento delantero si lo querés compartir."
      />

      <OfferCard>
        <View
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 28 }}
        >
          <Pressable
            onPress={() => setSeats(Math.max(1, seats - 1))}
            style={seatStepperStyles.button}
          >
            <Text style={seatStepperStyles.symbol}>−</Text>
          </Pressable>
          <Text
            style={{
              minWidth: 90,
              color: offerColors.primary,
              fontFamily: 'PlusJakartaSans-Black',
              fontSize: 72,
              lineHeight: 80,
              textAlign: 'center',
            }}
          >
            {seats}
          </Text>
          <Pressable
            onPress={() => setSeats(Math.min(4, seats + 1))}
            style={seatStepperStyles.button}
          >
            <Text style={seatStepperStyles.symbol}>+</Text>
          </Pressable>
        </View>
      </OfferCard>
    </OfferScreen>
  );
}

const seatStepperStyles = {
  button: {
    width: 58,
    height: 58,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: offerColors.disabledBorder,
    backgroundColor: offerColors.surface,
  },
  symbol: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 28,
    lineHeight: 34,
  },
};
