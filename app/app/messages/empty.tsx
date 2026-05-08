import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function MessagesEmptyScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="08d · Messages · Empty"
      title="Aún no tienes mensajes"
      description="Cuando envíes o recibas mensajes de viaje, aparecerán aquí."
      backHref="/messages"
    />
  );
}
