import { StepScreen } from '@car/ui';

export default function MessagesEmptyScreen(): JSX.Element {
  return (
    <StepScreen
      eyebrow="08d · Messages · Empty"
      title="Aún no tienes mensajes"
      description="Cuando envíes o recibas mensajes de viaje, aparecerán aquí."
      backHref="/messages"
    />
  );
}
