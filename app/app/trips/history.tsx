import { StepScreen } from '@car/ui';

export default function TripHistoryScreen(): JSX.Element {
  return (
    <StepScreen
      eyebrow="05e · Historial"
      title="Historial de viajes"
      description="Revisá tus viajes anteriores y comprobantes relacionados."
      backHref="/(root)/(tabs)/trips"
    />
  );
}
