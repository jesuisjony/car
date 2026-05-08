import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function ProfileEditScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="07b · Perfil · Editar perfil"
      title="Editar perfil"
      backHref="/(root)/(tabs)/profile"
    />
  );
}
