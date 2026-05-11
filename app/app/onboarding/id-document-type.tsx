import { useOnboardingStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OnboardingIdDocumentTypeScreen(): JSX.Element {
  useOnboardingStep('id-document-type');

  return (
    <StepScreen
      eyebrow="02c · ID · Tipo de documento"
      title="¿Qué documento vas a usar?"
      description="DNI, licencia u otro documento válido según tu cuenta."
      nextHref="/onboarding/id-front"
      backHref="/onboarding/id-country"
    />
  );
}
