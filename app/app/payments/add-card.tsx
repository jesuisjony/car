import { StepScreen } from '@car/ui';

export default function PaymentsAddCardScreen(): JSX.Element {
  return (
    <StepScreen
      eyebrow="06c · Pagos · Agregar tarjeta"
      title="Agregar tarjeta"
      description="Guardamos métodos para futuros pagos y reservas."
      nextHref="/payments/choose-method"
      backHref="/payments/methods"
    />
  );
}
