import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function ProfileSettingsScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="07g · Perfil · Ajustes"
      title="Ajustes"
      backHref="/(root)/(tabs)/profile"
    />
  );
}
