import { StepScreen } from '@car/ui';

export default function OfferRatingScreen(): JSX.Element {
  return (
    <StepScreen
      eyebrow="03z · Ofrecer · Calificar pasajeros"
      title="Califica a tus pasajeros"
      description="Tu calificación mejora la seguridad de la comunidad."
      nextHref="/(root)/(tabs)/trips"
      nextLabel="Finalizar"
      backHref="/offer/start-trip-detail"
    />
  );
}
