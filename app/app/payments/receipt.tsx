import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function PaymentsReceiptScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="06h · Pagos · Comprobante"
      title="Comprobante"
      description="Detalle final del movimiento y referencia de pago."
      backHref="/payments/wallet"
    />
  );
}
