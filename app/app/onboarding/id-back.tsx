import { useOnboardingStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OnboardingIdBackScreen(): JSX.Element {
  useOnboardingStep('id-back');

  return (
    <StepScreen
      eyebrow="02e · ID · Dorso"
      title="Subí el dorso del documento"
      description="Incluí todos los bordes para evitar rechazos por calidad."
      nextHref="/onboarding/id-selfie"
      backHref="/onboarding/id-front"
    />
  );
}
