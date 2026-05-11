import { useOfferStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OfferVehicleBrandScreen(): JSX.Element {
  useOfferStep('vehicle-brand');

  return (
    <StepScreen
      eyebrow="03d · Verificación · Marca nativa"
      title="Marca del vehículo"
      nextHref="/offer/vehicle-model"
      backHref="/offer/background-check"
    />
  );
}
