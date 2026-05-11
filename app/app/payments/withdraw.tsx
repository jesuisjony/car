import { StepScreen } from '@car/ui';

export default function PaymentsWithdrawScreen(): JSX.Element {
  return (
    <StepScreen
      eyebrow="06d · Pagos · Retirar"
      title="Retirar saldo"
      nextHref="/payments/withdraw-sent"
      backHref="/payments/wallet"
    />
  );
}
