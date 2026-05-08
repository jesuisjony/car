import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function ProfileVehicleYearScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="07k · Vehículo · Año"
      title="Año"
      backHref="/profile/vehicle-model"
    />
  );
}
