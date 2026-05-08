import { useOnboardingStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OnboardingLicenseDocumentScreen(): JSX.Element {
  useOnboardingStep('license-document');

  return (
    <FlowScaffoldScreen
      eyebrow="02a · Licencia · Documento"
      title="Confirma tu documento"
      description="Vamos a pedir fotos claras de tu licencia o documento válido."
      nextHref="/onboarding/id-country"
      backHref="/onboarding/license-argentina"
    />
  );
}
