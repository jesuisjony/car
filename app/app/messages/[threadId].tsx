import { useLocalSearchParams } from 'expo-router';

import { StepScreen } from '@car/ui';

export default function MessageThreadScreen(): JSX.Element {
  const params = useLocalSearchParams<{ threadId?: string }>();

  return (
    <StepScreen
      eyebrow="08b · Messages · Chat"
      title={`Chat ${params.threadId ?? ''}`}
      nextHref="/messages/trip-context"
      nextLabel="Ver contexto del viaje"
      backHref="/messages"
    />
  );
}
