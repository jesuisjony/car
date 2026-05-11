import { useRouter } from 'expo-router';
import { useState } from 'react';

import { LabeledInputField, StepScreen } from '@car/ui';

import { useRequestFormStore } from '../../src/store/requestForm';

export default function RequestOriginScreen(): JSX.Element {
  const router = useRouter();
  const { origin: storedOrigin, setOrigin } = useRequestFormStore();
  const [origin, setOriginLocal] = useState(storedOrigin ?? '');
  const [hasSubmitted, setHasSubmitted] = useState(false);

  const errorMessage =
    hasSubmitted && origin.trim().length === 0 ? 'Ingresá un punto de salida.' : undefined;

  return (
    <StepScreen
      eyebrow="04c · Solicitar · Origen"
      title="Elegí tu origen"
      description="Podés usar direcciones recientes o buscar una nueva ubicación."
      onPrimaryPress={() => {
        setHasSubmitted(true);
        if (origin.trim().length === 0) {
          return;
        }
        setOrigin(origin);
        router.push('/request/destination');
      }}
      onSecondaryPress={() => {
        router.push('/request/calendar');
      }}
      errorMessage={errorMessage}
    >
      <LabeledInputField
        label="Punto de salida"
        value={origin}
        onChangeText={setOriginLocal}
        placeholder="Ej: Palermo, CABA"
        autoCapitalize="words"
        autoCorrect={false}
      />
    </StepScreen>
  );
}
