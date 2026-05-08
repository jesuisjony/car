import { useOfferStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferVehicleBrandScreen(): JSX.Element {
  useOfferStep('vehicle-brand');

  return (
    <FlowScaffoldScreen
      eyebrow="03d · Verificación · Marca nativa"
      title="Marca del vehículo"
      nextHref="/offer/vehicle-model"
      backHref="/offer/background-check"
    />
  );
}
