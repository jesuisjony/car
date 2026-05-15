import { StepScreen } from '@car/ui';

export default function OfferAddCardSheetScreen(): JSX.Element {
  return (
    <StepScreen
      eyebrow="03v · Ofrecer · Agregar tarjeta sheet"
      title="Agregar tarjeta"
      nextHref="/offer/payment-method-sheet"
      nextLabel="Guardar y volver"
      backHref="/offer/payment-method-sheet"
    />
  );
}
