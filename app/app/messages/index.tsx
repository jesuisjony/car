import { useRouter } from 'expo-router';
import { Text } from 'react-native';

import { SectionCard, StepScreen } from '@car/ui';

export default function MessagesInboxScreen(): JSX.Element {
  const router = useRouter();

  return (
    <StepScreen
      eyebrow="08a · Messages · Inbox"
      title="Inbox"
      description="Conversaciones activas sobre tus viajes."
      onSecondaryPress={() => {
        router.push('/(root)/(tabs)/messages');
      }}
    >
      <SectionCard title="Chat activo">
        <Text
          className="text-small font-semibold text-primary-600"
          onPress={() => {
            router.push('/messages/demo-thread');
          }}
        >
          Abrir conversación
        </Text>
      </SectionCard>
      <Text
        className="text-small font-semibold text-primary-600"
        onPress={() => {
          router.push('/messages/empty');
        }}
      >
        Ver estado vacío
      </Text>
      <Text className="text-caption text-gray-500">
        Las acciones de mensaje se muestran como sheet global.
      </Text>
    </StepScreen>
  );
}
