import { useOfferStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OfferVehicleSummaryScreen(): JSX.Element {
  useOfferStep('vehicle-summary');

  return (
    <StepScreen
      eyebrow="03g · Verificación · Vehículo resumen"
      title="Revisa los datos del vehículo"
      nextHref="/offer/license-plate"
      backHref="/offer/vehicle-year"
    />
  );
}
