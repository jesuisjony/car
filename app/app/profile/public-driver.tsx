import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function ProfilePublicDriverScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="07f · Perfil público · Conductor"
      title="Perfil público de conductor"
      backHref="/(root)/(tabs)/profile"
    />
  );
}
