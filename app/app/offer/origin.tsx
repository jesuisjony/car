import { useOfferStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferOriginScreen(): JSX.Element {
  useOfferStep('origin');

  return (
    <FlowScaffoldScreen
      eyebrow="03j · Ofrecer · Origen"
      title="Define origen del viaje"
      nextHref="/offer/destination"
      backHref="/offer/review-pending"
    />
  );
}
