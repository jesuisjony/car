import { useOfferStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OfferStopScreen(): JSX.Element {
  useOfferStep('stop');

  return (
    <StepScreen
      eyebrow="03m · Ofrecer · Parada"
      title="Configura una parada"
      nextHref="/offer/schedule"
      backHref="/offer/stops"
    />
  );
}
