import { useOfferStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OfferPickupReviewScreen(): JSX.Element {
  useOfferStep('pickup-review');

  return (
    <StepScreen
      eyebrow="03s · Ofrecer · Revisar punto de recogida"
      title="Revisá el punto de recogida"
      nextHref="/offer/upcoming-trip"
      backHref="/offer/price"
    />
  );
}
