import { useLocalSearchParams } from 'expo-router';

import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function MessageThreadScreen(): JSX.Element {
  const params = useLocalSearchParams<{ threadId?: string }>();

  return (
    <FlowScaffoldScreen
      eyebrow="08b · Messages · Chat"
      title={`Chat ${params.threadId ?? ''}`}
      nextHref="/messages/trip-context"
      nextLabel="Ver contexto del viaje"
      backHref="/messages"
    />
  );
}
