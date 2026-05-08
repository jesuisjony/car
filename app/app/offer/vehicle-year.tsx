import { useOfferStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferVehicleYearScreen(): JSX.Element {
  useOfferStep('vehicle-year');

  return (
    <FlowScaffoldScreen
      eyebrow="03f · Verificación · Año nativo"
      title="Año del vehículo"
      nextHref="/offer/vehicle-summary"
      backHref="/offer/vehicle-model"
    />
  );
}
