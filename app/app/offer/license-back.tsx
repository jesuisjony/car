import { useOfferStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OfferLicenseBackScreen(): JSX.Element {
  useOfferStep('license-back');

  return (
    <StepScreen
      eyebrow="03b · Licencia · Dorso"
      title="Subí dorso de tu licencia"
      description="Completamos la verificación con la cara posterior."
      nextHref="/offer/background-check"
      backHref="/offer/license-front"
    />
  );
}
