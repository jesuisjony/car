import { useRouter } from 'expo-router';
import { useState } from 'react';

import { OptionList, StepScreen } from '@car/ui';

type RatingOptionId = 'excellent' | 'good' | 'improve';

export default function RequestRatingScreen(): JSX.Element {
  const router = useRouter();
  const [rating, setRating] = useState<RatingOptionId>('good');

  return (
    <StepScreen
      eyebrow="04k · Calificar persona"
      title="Califica tu experiencia"
      description="Tu feedback ayuda a mantener la comunidad segura y confiable."
      onPrimaryPress={() => {
        router.push('/request');
      }}
      primaryLabel="Finalizar"
      onSecondaryPress={() => {
        router.push('/request/status');
      }}
    >
      <OptionList
        options={[
          {
            id: 'excellent',
            label: 'Excelente',
            description: 'Todo salió mejor de lo esperado',
          },
          {
            id: 'good',
            label: 'Buena',
            description: 'El viaje cumplió con lo acordado',
          },
          {
            id: 'improve',
            label: 'Podría mejorar',
            description: 'Tuviste un problema durante el viaje',
          },
        ]}
        selectedId={rating}
        onSelect={setRating}
      />
    </StepScreen>
  );
}
