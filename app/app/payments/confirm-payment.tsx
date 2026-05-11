import { StepScreen } from '@car/ui';

export default function PaymentsConfirmPaymentScreen(): JSX.Element {
  return (
    <StepScreen
      eyebrow="06g · Pagos · Confirmar pago"
      title="Confirmar pago"
      nextHref="/payments/receipt"
      backHref="/payments/choose-method"
    />
  );
}
