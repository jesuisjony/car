import { useOfferStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OfferScheduleScreen(): JSX.Element {
  useOfferStep('schedule');

  return (
    <StepScreen
      eyebrow="03n · Ofrecer · Horario"
      title="Define horario de salida"
      nextHref="/offer/meeting-point"
      backHref="/offer/stop"
    />
  );
}
