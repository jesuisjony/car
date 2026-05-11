import { useOnboardingStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OnboardingLicenseDocumentScreen(): JSX.Element {
  useOnboardingStep('license-document');

  return (
    <StepScreen
      eyebrow="02a · Licencia · Documento"
      title="Confirma tu documento"
      description="Vamos a pedir fotos claras de tu licencia o documento válido."
      nextHref="/onboarding/id-country"
      backHref="/onboarding/license-argentina"
    />
  );
}
