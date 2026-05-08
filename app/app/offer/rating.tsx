import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferRatingScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="03z · Ofrecer · Calificar pasajeros"
      title="Califica a tus pasajeros"
      description="Tu calificación mejora la seguridad de la comunidad."
      nextHref="/(root)/(tabs)/trips"
      nextLabel="Finalizar"
      backHref="/offer/start-trip-detail"
    />
  );
}
