import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function PaymentsWithdrawScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="06d · Pagos · Retirar"
      title="Retirar saldo"
      nextHref="/payments/withdraw-sent"
      backHref="/payments/wallet"
    />
  );
}
