import { useOfferStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferLicenseFrontScreen(): JSX.Element {
  useOfferStep('license-front');

  return (
    <FlowScaffoldScreen
      eyebrow="03a · Licencia · Frente"
      title="Subí frente de tu licencia"
      description="Necesitamos una foto clara para validar legibilidad y vigencia."
      nextHref="/offer/license-back"
      backHref="/offer"
    />
  );
}
