import { StepScreen } from '@car/ui';

export default function ProfileVehicleBrandScreen(): JSX.Element {
  return (
    <StepScreen
      eyebrow="07i · Vehículo · Marca"
      title="Marca"
      nextHref="/profile/vehicle-model"
      backHref="/profile/vehicle-summary"
    />
  );
}
