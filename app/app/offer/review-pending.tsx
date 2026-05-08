import { useOfferStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferReviewPendingScreen(): JSX.Element {
  useOfferStep('review-pending');

  return (
    <FlowScaffoldScreen
      eyebrow="03i · Verificación · En revisión"
      title="Tu verificación está en revisión"
      description="Estamos revisando tu licencia y vehículo. Te avisaremos cuando puedas volver a configurar y publicar viajes."
      backHref="/(root)/(tabs)"
      backLabel="Volver al inicio"
      footerNote="Hasta que la revisión quede aprobada, no podrás configurar un viaje como conductor."
    />
  );
}
