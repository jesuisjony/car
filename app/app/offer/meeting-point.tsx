import { useOfferStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferMeetingPointScreen(): JSX.Element {
  useOfferStep('meeting-point');

  return (
    <FlowScaffoldScreen
      eyebrow="03o · Ofrecer · Punto de encuentro"
      title="Punto de encuentro"
      nextHref="/offer/seats"
      backHref="/offer/schedule"
    />
  );
}
