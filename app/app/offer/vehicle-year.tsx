import { useOfferStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OfferVehicleYearScreen(): JSX.Element {
  useOfferStep('vehicle-year');

  return (
    <StepScreen
      eyebrow="03f · Verificación · Año nativo"
      title="Año del vehículo"
      nextHref="/offer/vehicle-summary"
      backHref="/offer/vehicle-model"
    />
  );
}
