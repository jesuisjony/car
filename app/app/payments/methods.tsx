import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function PaymentsMethodsScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="06b · Pagos · Métodos"
      title="Métodos de pago"
      description="Gestioná tarjetas y cuentas bancarias."
      nextHref="/payments/add-card"
      backHref="/payments/wallet"
    />
  );
}
