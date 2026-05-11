import { useOfferStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OfferBaggageScreen(): JSX.Element {
  useOfferStep('baggage');

  return (
    <StepScreen
      eyebrow="03q · Ofrecer · Equipaje"
      title="Reglas de equipaje"
      nextHref="/offer/price"
      backHref="/offer/seats"
    />
  );
}
