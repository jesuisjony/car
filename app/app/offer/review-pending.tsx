import { useOfferStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OfferReviewPendingScreen(): JSX.Element {
  useOfferStep('review-pending');

  return (
    <StepScreen
      eyebrow="03i · Verificación · En revisión"
      title="Tu verificación está en revisión"
      description="Estamos revisando tu licencia y vehículo. Te avisaremos cuando puedas volver a configurar y publicar viajes."
      backHref="/(root)/(tabs)"
      backLabel="Volver al inicio"
      footerNote="Hasta que la revisión quede aprobada, no podrás configurar un viaje como conductor."
    />
  );
}
