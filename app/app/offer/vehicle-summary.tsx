import { useOfferStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferVehicleSummaryScreen(): JSX.Element {
  useOfferStep('vehicle-summary');

  return (
    <FlowScaffoldScreen
      eyebrow="03g · Verificación · Vehículo resumen"
      title="Revisa los datos del vehículo"
      nextHref="/offer/license-plate"
      backHref="/offer/vehicle-year"
    />
  );
}
