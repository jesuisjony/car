import { useOfferStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OfferOriginScreen(): JSX.Element {
  useOfferStep('origin');

  return (
    <StepScreen
      eyebrow="03j · Ofrecer · Origen"
      title="Define origen del viaje"
      nextHref="/offer/destination"
      backHref="/offer/review-pending"
    />
  );
}
