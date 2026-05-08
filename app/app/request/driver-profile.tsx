import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function RequestDriverProfileScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="04g · Conductor · Perfil público"
      title="Perfil del conductor"
      description="Reputación, verificación y reseñas de otros pasajeros."
      backHref="/request/demo-trip"
    />
  );
}
