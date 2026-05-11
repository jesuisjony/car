import { StepScreen } from '@car/ui';

export default function PaymentsWithdrawSentScreen(): JSX.Element {
  return (
    <StepScreen
      eyebrow="06e · Pagos · Retiro enviado"
      title="Retiro enviado"
      description="Te avisaremos cuando el retiro esté acreditado."
      nextHref="/payments/receipt"
      backHref="/payments/wallet"
    />
  );
}
