import { useOfferStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OfferStartTripScreen(): JSX.Element {
  useOfferStep('start-trip');

  return (
    <StepScreen
      eyebrow="03ab · Inicio conductor · Iniciar viaje"
      title="¿Listo para iniciar viaje?"
      nextHref="/offer/start-trip-detail"
      backHref="/offer/upcoming-trip"
    />
  );
}
