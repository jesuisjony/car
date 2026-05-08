import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function ProfileVehicleModelScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="07j · Vehículo · Modelo"
      title="Modelo"
      nextHref="/profile/vehicle-year"
      backHref="/profile/vehicle-brand"
    />
  );
}
