import { StepScreen } from '@car/ui';

export default function ProfileVehicleSummaryScreen(): JSX.Element {
  return (
    <StepScreen
      eyebrow="07h · Vehículo · Resumen"
      title="Vehículo"
      nextHref="/profile/vehicle-brand"
      backHref="/(root)/(tabs)/profile"
    />
  );
}
