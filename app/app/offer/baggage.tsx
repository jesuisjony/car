import { useOfferStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferBaggageScreen(): JSX.Element {
  useOfferStep('baggage');

  return (
    <FlowScaffoldScreen
      eyebrow="03q · Ofrecer · Equipaje"
      title="Reglas de equipaje"
      nextHref="/offer/price"
      backHref="/offer/seats"
    />
  );
}
