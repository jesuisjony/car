import { useOnboardingStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OnboardingIdCountryScreen(): JSX.Element {
  useOnboardingStep('id-country');

  return (
    <StepScreen
      eyebrow="02b · ID · País"
      title="Selecciona país del documento"
      description="Por defecto usamos Argentina para validar el formato correcto."
      nextHref="/onboarding/id-document-type"
      backHref="/onboarding/license-document"
    />
  );
}
