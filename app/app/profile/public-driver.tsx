import { StepScreen } from '@car/ui';

export default function ProfilePublicDriverScreen(): JSX.Element {
  return (
    <StepScreen
      eyebrow="07f · Perfil público · Conductor"
      title="Perfil público de conductor"
      backHref="/(root)/(tabs)/profile"
    />
  );
}
