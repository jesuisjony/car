import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function PaymentsConfirmPaymentScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="06g · Pagos · Confirmar pago"
      title="Confirmar pago"
      nextHref="/payments/receipt"
      backHref="/payments/choose-method"
    />
  );
}
