import { useOfferStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferStopsScreen(): JSX.Element {
  useOfferStep('stops');

  return (
    <FlowScaffoldScreen
      eyebrow="03l · Ofrecer · Paradas"
      title="Agregar paradas intermedias"
      nextHref="/offer/stop"
      backHref="/offer/destination"
    />
  );
}
