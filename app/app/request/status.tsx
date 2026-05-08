import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function RequestStatusScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="04j · Solicitar · Estado"
      title="Solicitud enviada"
      description="Te avisamos cuando el conductor confirme o rechace el viaje. Si lo acepta, recién entonces procesaremos el cobro con este método."
      nextHref="/request/rating"
      nextLabel="Continuar"
      backHref="/request"
    />
  );
}
