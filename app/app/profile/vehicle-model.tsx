import { StepScreen } from '@car/ui';

export default function ProfileVehicleModelScreen(): JSX.Element {
  return (
    <StepScreen
      eyebrow="07j · Vehículo · Modelo"
      title="Modelo"
      nextHref="/profile/vehicle-year"
      backHref="/profile/vehicle-brand"
    />
  );
}
