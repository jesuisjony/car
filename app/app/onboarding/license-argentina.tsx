import { useOnboardingStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OnboardingLicenseArgentinaScreen(): JSX.Element {
  useOnboardingStep('license-argentina');

  return (
    <StepScreen
      eyebrow="02 · Licencia Argentina"
      title="Comencemos tu verificación"
      description="Necesitamos validar identidad y documentos para habilitar todos los viajes."
      nextHref="/onboarding/license-document"
      nextLabel="Continuar"
      backHref="/request"
    />
  );
}
