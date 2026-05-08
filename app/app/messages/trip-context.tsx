import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function MessagesTripContextScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="08c · Messages · Trip Context"
      title="Contexto del viaje"
      backHref="/messages/demo-thread"
    />
  );
}
