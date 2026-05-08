import { useOfferStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferStartTripScreen(): JSX.Element {
  useOfferStep('start-trip');

  return (
    <FlowScaffoldScreen
      eyebrow="03ab · Inicio conductor · Iniciar viaje"
      title="¿Listo para iniciar viaje?"
      nextHref="/offer/start-trip-detail"
      backHref="/offer/upcoming-trip"
    />
  );
}
