import { useOfferStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferScheduleScreen(): JSX.Element {
  useOfferStep('schedule');

  return (
    <FlowScaffoldScreen
      eyebrow="03n · Ofrecer · Horario"
      title="Define horario de salida"
      nextHref="/offer/meeting-point"
      backHref="/offer/stop"
    />
  );
}
