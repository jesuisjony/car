import { useOfferStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OfferSeatsScreen(): JSX.Element {
  useOfferStep('seats');

  return (
    <StepScreen
      eyebrow="03p · Ofrecer · Asientos"
      title="Cantidad de asientos"
      nextHref="/offer/baggage"
      backHref="/offer/meeting-point"
    />
  );
}
