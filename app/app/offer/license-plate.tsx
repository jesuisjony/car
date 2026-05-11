import { useOfferStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OfferLicensePlateScreen(): JSX.Element {
  useOfferStep('license-plate');

  return (
    <StepScreen
      eyebrow="03h · Verificación · Patente"
      title="Ingresa tu patente"
      nextHref="/offer/review-pending"
      backHref="/offer/vehicle-summary"
    />
  );
}
