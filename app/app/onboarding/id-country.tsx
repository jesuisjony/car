import { useOnboardingStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OnboardingIdCountryScreen(): JSX.Element {
  useOnboardingStep('id-country');

  return (
    <FlowScaffoldScreen
      eyebrow="02b · ID · País"
      title="Selecciona país del documento"
      description="Por defecto usamos Argentina para validar el formato correcto."
      nextHref="/onboarding/id-document-type"
      backHref="/onboarding/license-document"
    />
  );
}
