import { useOfferStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OfferBackgroundCheckScreen(): JSX.Element {
  useOfferStep('background-check');

  return (
    <StepScreen
      eyebrow="03c · Verificación · Antecedentes"
      title="Validación de antecedentes"
      description="Procesamos chequeos requeridos para habilitar viajes como conductor."
      nextHref="/offer/vehicle-brand"
      backHref="/offer/license-back"
    />
  );
}
