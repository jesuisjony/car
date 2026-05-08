import { useOfferStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferPriceScreen(): JSX.Element {
  useOfferStep('price');

  return (
    <FlowScaffoldScreen
      eyebrow="03r · Ofrecer · Precio"
      title="Define el precio por asiento"
      nextHref="/offer/payment-method-sheet"
      backHref="/offer/baggage"
      footerNote="No cobramos hasta que el viaje sea confirmado por el conductor."
    />
  );
}
