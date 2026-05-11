import { useOfferStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OfferStopsScreen(): JSX.Element {
  useOfferStep('stops');

  return (
    <StepScreen
      eyebrow="03l · Ofrecer · Paradas"
      title="Agregar paradas intermedias"
      nextHref="/offer/stop"
      backHref="/offer/destination"
    />
  );
}
