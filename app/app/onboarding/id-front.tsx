import { useOnboardingStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OnboardingIdFrontScreen(): JSX.Element {
  useOnboardingStep('id-front');

  return (
    <StepScreen
      eyebrow="02d · ID · Frente"
      title="Subí el frente del documento"
      description="Asegurate de que la foto esté nítida y completa."
      nextHref="/onboarding/id-back"
      backHref="/onboarding/id-document-type"
    />
  );
}
