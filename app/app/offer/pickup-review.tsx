import { useOfferStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferPickupReviewScreen(): JSX.Element {
  useOfferStep('pickup-review');

  return (
    <FlowScaffoldScreen
      eyebrow="03s · Ofrecer · Revisar punto de recogida"
      title="Revisá el punto de recogida"
      nextHref="/offer/upcoming-trip"
      backHref="/offer/price"
    />
  );
}
