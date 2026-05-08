import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferBankDetailsSheetScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="03y · Ofrecer · Datos bancarios sheet"
      title="Datos bancarios"
      nextHref="/offer/payment-method-sheet"
      nextLabel="Guardar y volver"
      backHref="/offer/payment-method-sheet"
    />
  );
}
