import { useOfferStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OfferDestinationScreen(): JSX.Element {
  useOfferStep('destination');

  return (
    <StepScreen
      eyebrow="03k · Ofrecer · Destino"
      title="Define destino del viaje"
      nextHref="/offer/stops"
      backHref="/offer/origin"
    />
  );
}
