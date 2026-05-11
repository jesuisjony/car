import { useRouter } from 'expo-router';
import { useEffect } from 'react';

import { StepScreen } from '@car/ui';
import { useOfferStep } from '../../src/hooks/useFlowStep';
import { useFlowProgressStore } from '../../src/store/flowProgress';

export default function OfferStartTripDetailScreen(): JSX.Element {
  const router = useRouter();
  useOfferStep('start-trip-detail');
  const clearOfferProgress = useFlowProgressStore((state) => state.clearOfferProgress);

  useEffect(() => {
    clearOfferProgress();
  }, [clearOfferProgress]);

  return (
    <StepScreen
      eyebrow="03ac · Iniciar viaje · Detalle"
      title="Viaje en curso"
      description="Seguimiento activo hasta completar y luego calificar pasajeros."
      primaryLabel="Calificar pasajeros"
      onPrimaryPress={() => {
        router.push('/offer/rating');
      }}
      onSecondaryPress={() => {
        router.push('/(root)/(tabs)/trips');
      }}
    />
  );
}
