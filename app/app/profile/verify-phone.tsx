import { StepScreen } from '@car/ui';

export default function ProfileVerifyPhoneScreen(): JSX.Element {
  return (
    <StepScreen
      eyebrow="07d · Perfil · Verificar teléfono"
      title="Verifica tu teléfono"
      nextHref="/(auth)/phone-verify"
      backHref="/profile/verifications"
    />
  );
}
