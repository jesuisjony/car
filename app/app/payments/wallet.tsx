import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function PaymentsWalletScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="06a · Pagos · Billetera"
      title="Tu billetera"
      description="Balance, ingresos y retiros disponibles."
      nextHref="/payments/methods"
      backHref="/(root)/(tabs)/profile"
    />
  );
}
