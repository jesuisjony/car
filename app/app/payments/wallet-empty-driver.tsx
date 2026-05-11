import { StepScreen } from '@car/ui';

export default function PaymentsWalletEmptyDriverScreen(): JSX.Element {
  return (
    <StepScreen
      eyebrow="06a.1 · Pagos · Billetera sin conductor"
      title="Aún no tienes ingresos"
      description="Publica un viaje para empezar a generar movimientos."
      nextHref="/offer"
      nextLabel="Ofrecer un viaje"
      backHref="/payments/wallet"
    />
  );
}
