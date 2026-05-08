import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function TripHistoryScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="05e · Historial"
      title="Historial de viajes"
      description="Revisá tus viajes anteriores y comprobantes relacionados."
      backHref="/(root)/(tabs)/trips"
    />
  );
}
