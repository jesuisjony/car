import { StepScreen } from '@car/ui';

export default function ProfilePublicPassengerScreen(): JSX.Element {
  return (
    <StepScreen
      eyebrow="07e · Perfil público · Pasajero"
      title="Perfil público de pasajero"
      backHref="/(root)/(tabs)/profile"
    />
  );
}
