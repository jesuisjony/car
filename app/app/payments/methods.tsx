import { StepScreen } from '@car/ui';

export default function PaymentsMethodsScreen(): JSX.Element {
  return (
    <StepScreen
      eyebrow="06b · Pagos · Métodos"
      title="Métodos de pago"
      description="Gestioná tarjetas y cuentas bancarias."
      nextHref="/payments/add-card"
      backHref="/payments/wallet"
    />
  );
}
