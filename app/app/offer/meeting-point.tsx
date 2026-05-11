import { useOfferStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OfferMeetingPointScreen(): JSX.Element {
  useOfferStep('meeting-point');

  return (
    <StepScreen
      eyebrow="03o · Ofrecer · Punto de encuentro"
      title="Punto de encuentro"
      nextHref="/offer/seats"
      backHref="/offer/schedule"
    />
  );
}
