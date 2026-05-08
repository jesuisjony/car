import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function PaymentsChooseMethodScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="06f · Pagos · Elegir método"
      title="Elegí método"
      nextHref="/payments/confirm-payment"
      backHref="/payments/methods"
    />
  );
}
