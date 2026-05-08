import { useOfferStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferUpcomingTripScreen(): JSX.Element {
  useOfferStep('upcoming-trip');

  return (
    <FlowScaffoldScreen
      eyebrow="03aa · Próximo viaje · Detalle"
      title="Tu viaje está publicado"
      description="Cuando se acerque la fecha, podrás iniciar el viaje desde aquí."
      nextHref="/offer/start-trip"
      backHref="/(root)/(tabs)/trips"
    />
  );
}
