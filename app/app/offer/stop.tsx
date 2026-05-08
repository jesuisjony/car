import { useOfferStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferStopScreen(): JSX.Element {
  useOfferStep('stop');

  return (
    <FlowScaffoldScreen
      eyebrow="03m · Ofrecer · Parada"
      title="Configura una parada"
      nextHref="/offer/schedule"
      backHref="/offer/stops"
    />
  );
}
