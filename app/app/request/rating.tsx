import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function RequestRatingScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="04k · Calificar persona"
      title="Califica tu experiencia"
      description="Tu feedback ayuda a mantener la comunidad segura y confiable."
      nextHref="/request"
      nextLabel="Finalizar"
      backHref="/request/status"
    />
  );
}
