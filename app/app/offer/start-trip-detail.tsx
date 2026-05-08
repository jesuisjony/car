import { useEffect } from 'react';

import { useOfferStep } from '../../src/hooks/useFlowStep';
import { useFlowProgressStore } from '../../src/store/flowProgress';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferStartTripDetailScreen(): JSX.Element {
  useOfferStep('start-trip-detail');
  const clearOfferProgress = useFlowProgressStore((state) => state.clearOfferProgress);

  useEffect(() => {
    clearOfferProgress();
  }, [clearOfferProgress]);

  return (
    <FlowScaffoldScreen
      eyebrow="03ac · Iniciar viaje · Detalle"
      title="Viaje en curso"
      description="Seguimiento activo hasta completar y luego calificar pasajeros."
      nextHref="/offer/rating"
      nextLabel="Calificar pasajeros"
      backHref="/(root)/(tabs)/trips"
    />
  );
}
