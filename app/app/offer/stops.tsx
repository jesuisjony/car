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

export default function OfferStopsScreen(): JSX.Element {
  const router = useRouter();
  const [stops, setStops] = useState<string[]>([]);

  return (
    <OfferScreen
      footer={<OfferButton onPress={() => router.push('/offer/schedule')}>Continuar</OfferButton>}
    >
      <OfferHeader stepText="Paso 3 de 9" onBackPress={() => router.back()} />
      <OfferProgressBar step={3} total={9} />
      <OfferTitleBlock
        title="¿Hacés paradas?"
        subtitle="Agregá paradas intermedias para que más pasajeros encuentren tu viaje."
      />

      <View style={{ gap: 12 }}>
        {stops.map((stop, index) => (
          <OfferCard key={`${stop}-${index}`} style={{ paddingVertical: 14 }}>
            <Text
              style={{
                color: offerColors.primary,
                fontFamily: 'PlusJakartaSans-Bold',
                fontSize: 16,
                lineHeight: 20,
              }}
            >
              {index + 1}. {stop}
            </Text>
          </OfferCard>
        ))}
        <Pressable
          onPress={() => setStops([...stops, `Parada ${stops.length + 1}`])}
          style={{
            minHeight: 56,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 16,
            borderWidth: 1,
            borderStyle: 'dashed',
            borderColor: offerColors.disabledBorder,
          }}
        >
          <Text
            style={{
              color: offerColors.primary,
              fontFamily: 'PlusJakartaSans-Bold',
              fontSize: 16,
              lineHeight: 20,
            }}
          >
            + Agregar parada
          </Text>
        </Pressable>
      </View>
    </OfferScreen>
  );
}
