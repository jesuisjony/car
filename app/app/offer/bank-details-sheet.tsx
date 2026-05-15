import { StepScreen } from '@car/ui';

export default function OfferBankDetailsSheetScreen(): JSX.Element {
  return (
    <StepScreen
      eyebrow="03y · Ofrecer · Datos bancarios sheet"
      title="Datos bancarios"
      nextHref="/offer/payment-method-sheet"
      nextLabel="Guardar y volver"
      backHref="/offer/payment-method-sheet"
    />
  );
}
