import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import {
  OfferButton,
  OfferChoice,
  OfferHeader,
  OfferProgressBar,
  OfferScreen,
  OfferTitleBlock,
} from '../../src/components/offer/PaperOfferFlow';

type BaggageOptionId = 'small' | 'medium' | 'large';

export default function OfferBaggageScreen(): JSX.Element {
  const router = useRouter();
  const [selected, setSelected] = useState<BaggageOptionId>('medium');

  const options = [
    { id: 'small' as const, label: 'Solo mochila', description: 'Equipaje liviano' },
    { id: 'medium' as const, label: 'Valija de cabina', description: 'Tamaño estándar' },
    { id: 'large' as const, label: 'Valija grande', description: 'Baúl completo disponible' },
  ];

  return (
    <OfferScreen
      footer={
        <OfferButton onPress={() => router.push('/offer/meeting-point')}>Continuar</OfferButton>
      }
    >
      <OfferHeader stepText="Paso 7 de 9" onBackPress={() => router.back()} />
      <OfferProgressBar step={7} total={9} />
      <OfferTitleBlock
        title="¿Qué equipaje aceptás?"
        subtitle="Los pasajeros ven esto antes de solicitar."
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
