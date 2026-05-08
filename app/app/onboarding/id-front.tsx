import { useOnboardingStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OnboardingIdFrontScreen(): JSX.Element {
  useOnboardingStep('id-front');

  return (
    <FlowScaffoldScreen
      eyebrow="02d · ID · Frente"
      title="Subí el frente del documento"
      description="Asegurate de que la foto esté nítida y completa."
      nextHref="/onboarding/id-back"
      backHref="/onboarding/id-document-type"
    />
  );
}
