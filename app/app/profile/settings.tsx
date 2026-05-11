import { StepScreen } from '@car/ui';

export default function ProfileSettingsScreen(): JSX.Element {
  return (
    <StepScreen
      eyebrow="07g · Perfil · Ajustes"
      title="Ajustes"
      backHref="/(root)/(tabs)/profile"
    />
  );
}
