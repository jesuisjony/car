import { useOfferStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferLicenseBackScreen(): JSX.Element {
  useOfferStep('license-back');

  return (
    <FlowScaffoldScreen
      eyebrow="03b · Licencia · Dorso"
      title="Subí dorso de tu licencia"
      description="Completamos la verificación con la cara posterior."
      nextHref="/offer/background-check"
      backHref="/offer/license-front"
    />
  );
}
