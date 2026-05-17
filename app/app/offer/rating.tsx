import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import {
  OfferButton,
  OfferChoice,
  OfferHeader,
  OfferScreen,
  OfferTitleBlock,
} from '../../src/components/offer/PaperOfferFlow';

type RatingOptionId = 'excellent' | 'good' | 'improve';

export default function OfferRatingScreen(): JSX.Element {
  const router = useRouter();
  const [selected, setSelected] = useState<RatingOptionId>('good');

  const options = [
    {
      id: 'excellent' as const,
      label: 'Excelente',
      description: 'Todo salió mejor de lo esperado',
    },
    { id: 'good' as const, label: 'Buena', description: 'El viaje cumplió con lo acordado' },
    {
      id: 'improve' as const,
      label: 'Podría mejorar',
      description: 'Tuviste un problema durante el viaje',
    },
  ];

  return (
    <OfferScreen
      footer={<OfferButton onPress={() => router.replace('/(root)/(tabs)')}>Finalizar</OfferButton>}
    >
      <OfferHeader onBackPress={() => router.back()} />
      <OfferTitleBlock
        title="¿Cómo fue el viaje?"
        subtitle="Tu feedback ayuda a mantener la comunidad segura."
      />

      <View style={{ gap: 12 }}>
        {options.map((opt) => (
          <OfferChoice
            key={opt.id}
            title={opt.label}
            description={opt.description}
            selected={selected === opt.id}
            onPress={() => setSelected(opt.id)}
          />
        ))}
      </View>
    </OfferScreen>
  );
}
