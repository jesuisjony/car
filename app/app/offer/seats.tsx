import { useOfferStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferSeatsScreen(): JSX.Element {
  useOfferStep('seats');

  return (
    <FlowScaffoldScreen
      eyebrow="03p · Ofrecer · Asientos"
      title="Cantidad de asientos"
      nextHref="/offer/baggage"
      backHref="/offer/meeting-point"
    />
  );
}
