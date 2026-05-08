import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function RequestOriginScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="04c · Solicitar · Origen"
      title="Elegí tu origen"
      description="Podés usar direcciones recientes o buscar una nueva ubicación."
      nextHref="/request/destination"
      backHref="/request/calendar"
    />
  );
}
