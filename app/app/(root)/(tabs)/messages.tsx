import { Link } from 'expo-router';
import { Text, View } from 'react-native';

import { SectionCard } from '@car/ui';

export default function MessagesTab(): JSX.Element {
  return (
    <View className="flex-1 bg-cream-50 px-5 py-12">
      <Text className="text-2xl font-bold text-primary-900">Mensajes</Text>
      <Text className="mt-2 text-sm text-gray-600">
        Conversaciones activas y contexto de viaje.
      </Text>

      <SectionCard title="Bandeja">
        <Link href="/messages" className="text-sm font-semibold text-primary-700">
          Abrir bandeja
        </Link>
      </SectionCard>
    </View>
  );
}
