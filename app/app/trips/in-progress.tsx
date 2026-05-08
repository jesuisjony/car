import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function TripInProgressScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="05c · Viaje en curso"
      title="Viaje en curso"
      description="Seguimiento en tiempo real y contacto con pasajeros."
      backHref="/(root)/(tabs)/trips"
    />
  );
}
