import { useRouter } from 'expo-router';
import { useState } from 'react';

import { LabeledInputField, StepScreen } from '@car/ui';

export default function RequestDestinationScreen(): JSX.Element {
  const router = useRouter();
  const [destination, setDestination] = useState('Mar del Plata');
  const [hasSubmitted, setHasSubmitted] = useState(false);

  const errorMessage =
    hasSubmitted && destination.trim().length === 0 ? 'Ingresá un punto de destino.' : undefined;

  return (
    <StepScreen
      eyebrow="04d · Solicitar · Destino"
      title="Elegí tu destino"
      description="Te mostramos opciones con mejor match según horario y ruta."
      onPrimaryPress={() => {
        setHasSubmitted(true);
        if (destination.trim().length === 0) {
          return;
        }
        router.push('/request/results');
      }}
      onSecondaryPress={() => {
        router.push('/request/origin');
      }}
      errorMessage={errorMessage}
    >
      <LabeledInputField
        label="Punto de destino"
        value={destination}
        onChangeText={setDestination}
        placeholder="Ej: Mar del Plata"
        autoCapitalize="words"
        autoCorrect={false}
      />
    </StepScreen>
  );
}
