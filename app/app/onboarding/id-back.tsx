import { useOnboardingStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OnboardingIdBackScreen(): JSX.Element {
  useOnboardingStep('id-back');

  return (
    <FlowScaffoldScreen
      eyebrow="02e · ID · Dorso"
      title="Subí el dorso del documento"
      description="Incluí todos los bordes para evitar rechazos por calidad."
      nextHref="/onboarding/id-selfie"
      backHref="/onboarding/id-front"
    />
  );
}
