import { useOfferStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OfferVehicleModelScreen(): JSX.Element {
  useOfferStep('vehicle-model');

  return (
    <StepScreen
      eyebrow="03e · Verificación · Modelo nativo"
      title="Modelo del vehículo"
      nextHref="/offer/vehicle-year"
      backHref="/offer/vehicle-brand"
    />
  );
}
