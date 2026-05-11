import { StepScreen } from '@car/ui';

export default function PaymentsReceiptScreen(): JSX.Element {
  return (
    <StepScreen
      eyebrow="06h · Pagos · Comprobante"
      title="Comprobante"
      description="Detalle final del movimiento y referencia de pago."
      backHref="/payments/wallet"
    />
  );
}
