import { useOfferStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OfferPriceScreen(): JSX.Element {
  useOfferStep('price');

  return (
    <StepScreen
      eyebrow="03r · Ofrecer · Precio"
      title="Define el precio por asiento"
      nextHref="/offer/payment-method-sheet"
      backHref="/offer/baggage"
      footerNote="No cobramos hasta que el viaje sea confirmado por el conductor."
    />
  );
}
