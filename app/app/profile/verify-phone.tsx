import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function ProfileVerifyPhoneScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="07d · Perfil · Verificar teléfono"
      title="Verifica tu teléfono"
      nextHref="/(auth)/phone-verify"
      backHref="/profile/verifications"
    />
  );
}
