import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function PaymentsAddCardScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="06c · Pagos · Agregar tarjeta"
      title="Agregar tarjeta"
      description="Guardamos métodos para futuros pagos y reservas."
      nextHref="/payments/choose-method"
      backHref="/payments/methods"
    />
  );
}
