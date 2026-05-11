import { StepScreen } from '@car/ui';

export default function PaymentsWalletScreen(): JSX.Element {
  return (
    <StepScreen
      eyebrow="06a · Pagos · Billetera"
      title="Tu billetera"
      description="Balance, ingresos y retiros disponibles."
      nextHref="/payments/methods"
      backHref="/(root)/(tabs)/profile"
    />
  );
}
