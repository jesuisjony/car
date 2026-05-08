import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function RequestDestinationScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="04d · Solicitar · Destino"
      title="Elegí tu destino"
      description="Te mostramos opciones con mejor match según horario y ruta."
      nextHref="/request/results"
      backHref="/request/origin"
    />
  );
}
