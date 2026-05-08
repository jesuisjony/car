import { useOfferStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferBackgroundCheckScreen(): JSX.Element {
  useOfferStep('background-check');

  return (
    <FlowScaffoldScreen
      eyebrow="03c · Verificación · Antecedentes"
      title="Validación de antecedentes"
      description="Procesamos chequeos requeridos para habilitar viajes como conductor."
      nextHref="/offer/vehicle-brand"
      backHref="/offer/license-back"
    />
  );
}
