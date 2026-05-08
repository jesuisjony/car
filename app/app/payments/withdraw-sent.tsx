import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function PaymentsWithdrawSentScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="06e · Pagos · Retiro enviado"
      title="Retiro enviado"
      description="Te avisaremos cuando el retiro esté acreditado."
      nextHref="/payments/receipt"
      backHref="/payments/wallet"
    />
  );
}
