import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import {
  OfferButton,
  OfferCard,
  OfferHeader,
  OfferProgressBar,
  OfferScreen,
  OfferTitleBlock,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';

export default function OfferScheduleScreen(): JSX.Element {
  const router = useRouter();
  const [date] = useState('Hoy');
  const [time] = useState('18:45');

  return (
    <OfferScreen
      footer={<OfferButton onPress={() => router.push('/offer/seats')}>Continuar</OfferButton>}
    >
      <OfferHeader stepText="Paso 4 de 9" onBackPress={() => router.back()} />
      <OfferProgressBar step={4} total={9} />
      <OfferTitleBlock
        title="¿Cuándo salís?"
        subtitle="Elegí un horario que puedas cumplir. Los pasajeros lo ven antes de solicitar."
      />

      <View style={{ flexDirection: 'row', gap: 12 }}>
        {[
          ['FECHA', date],
          ['HORA', time],
        ].map(([label, value], index) => (
          <OfferCard key={label} selected={index === 0} style={{ flex: 1, gap: 4 }}>
            <Text
              style={{
                color: offerColors.secondary,
                fontFamily: 'PlusJakartaSans-Black',
                fontSize: 12,
                letterSpacing: 1.2,
                lineHeight: 16,
              }}
            >
              {label}
            </Text>
            <Text
              style={{
                color: offerColors.primary,
                fontFamily: 'PlusJakartaSans-Black',
                fontSize: 17,
                lineHeight: 22,
              }}
            >
              {value}
            </Text>
          </OfferCard>
        ))}
      </View>
    </OfferScreen>
  );
}
