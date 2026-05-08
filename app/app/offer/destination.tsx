import { useOfferStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferDestinationScreen(): JSX.Element {
  useOfferStep('destination');

  return (
    <FlowScaffoldScreen
      eyebrow="03k · Ofrecer · Destino"
      title="Define destino del viaje"
      nextHref="/offer/stops"
      backHref="/offer/origin"
    />
  );
}
