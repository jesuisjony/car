import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function TripCompletedScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="05d · Viaje completado"
      title="Viaje completado"
      description="Resumen final y acciones de calificación o soporte."
      nextHref="/offer/rating"
      nextLabel="Calificar"
      backHref="/(root)/(tabs)/trips"
    />
  );
}
