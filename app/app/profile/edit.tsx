import { StepScreen } from '@car/ui';

export default function ProfileEditScreen(): JSX.Element {
  return (
    <StepScreen
      eyebrow="07b · Perfil · Editar perfil"
      title="Editar perfil"
      backHref="/(root)/(tabs)/profile"
    />
  );
}
