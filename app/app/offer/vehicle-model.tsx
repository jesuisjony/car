import { useOfferStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferVehicleModelScreen(): JSX.Element {
  useOfferStep('vehicle-model');

  return (
    <FlowScaffoldScreen
      eyebrow="03e · Verificación · Modelo nativo"
      title="Modelo del vehículo"
      nextHref="/offer/vehicle-year"
      backHref="/offer/vehicle-brand"
    />
  );
}
