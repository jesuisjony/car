import { useOfferStep } from '../../src/hooks/useFlowStep';
import { StepScreen } from '@car/ui';

export default function OfferIndexScreen(): JSX.Element {
  useOfferStep('license-front');

  return (
    <StepScreen
      eyebrow="03 · Inicio conductor"
      title="Configura tu perfil de conductor"
      description="Antes de publicar, completamos verificación de licencia y vehículo."
      nextHref="/offer/license-front"
      nextLabel="Continuar"
      backHref="/(root)/(tabs)"
    />
  );
}
