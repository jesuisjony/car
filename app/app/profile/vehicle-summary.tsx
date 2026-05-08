import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function ProfileVehicleSummaryScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="07h · Vehículo · Resumen"
      title="Vehículo"
      nextHref="/profile/vehicle-brand"
      backHref="/(root)/(tabs)/profile"
    />
  );
}
