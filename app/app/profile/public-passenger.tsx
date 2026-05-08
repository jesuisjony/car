import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function ProfilePublicPassengerScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="07e · Perfil público · Pasajero"
      title="Perfil público de pasajero"
      backHref="/(root)/(tabs)/profile"
    />
  );
}
