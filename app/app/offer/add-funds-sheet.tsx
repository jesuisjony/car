import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferAddFundsSheetScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="03t · Ofrecer · Agregar saldo sheet"
      title="Agregar saldo"
      description="Carga saldo para costos operativos y validaciones previas."
      nextHref="/offer/payment-method-sheet"
      backHref="/offer/price"
    />
  );
}
