import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferAddCardSheetScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="03v · Ofrecer · Agregar tarjeta sheet"
      title="Agregar tarjeta"
      nextHref="/offer/payment-method-sheet"
      nextLabel="Guardar y volver"
      backHref="/offer/payment-method-sheet"
    />
  );
}
