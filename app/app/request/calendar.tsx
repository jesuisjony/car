import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function RequestCalendarScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="04b · Solicitar · Calendario"
      title="¿Cuándo querés viajar?"
      description="Seleccioná una fecha para filtrar resultados disponibles."
      nextHref="/request/origin"
      backHref="/request"
    />
  );
}
