import { StepScreen } from '@car/ui';

export default function PaymentsChooseMethodScreen(): JSX.Element {
  return (
    <StepScreen
      eyebrow="06f · Pagos · Elegir método"
      title="Elegí método"
      nextHref="/payments/confirm-payment"
      backHref="/payments/methods"
    />
  );
}
