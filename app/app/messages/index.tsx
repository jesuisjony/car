import { Link } from 'expo-router';
import { Text } from 'react-native';

import { SectionCard } from '@car/ui';

import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function MessagesInboxScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="08a · Messages · Inbox"
      title="Inbox"
      description="Conversaciones activas sobre tus viajes."
      backHref="/(root)/(tabs)/messages"
    >
      <SectionCard title="Chat activo">
        <Link href="/messages/demo-thread" className="text-sm font-semibold text-primary-700">
          Abrir conversación
        </Link>
      </SectionCard>
      <Link href="/messages/empty" className="text-sm font-semibold text-primary-700">
        Ver estado vacío
      </Link>
      <Text className="text-xs text-gray-500">
        Las acciones de mensaje se muestran como sheet global.
      </Text>
    </FlowScaffoldScreen>
  );
}
