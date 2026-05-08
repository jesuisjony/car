import { useOfferStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferLicensePlateScreen(): JSX.Element {
  useOfferStep('license-plate');

  return (
    <FlowScaffoldScreen
      eyebrow="03h · Verificación · Patente"
      title="Ingresa tu patente"
      nextHref="/offer/review-pending"
      backHref="/offer/vehicle-summary"
    />
  );
}
