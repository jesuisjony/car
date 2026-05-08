import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function ProfileVehicleBrandScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="07i · Vehículo · Marca"
      title="Marca"
      nextHref="/profile/vehicle-model"
      backHref="/profile/vehicle-summary"
    />
  );
}
