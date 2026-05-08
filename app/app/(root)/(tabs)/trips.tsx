import { Link } from 'expo-router';
import { Text, View } from 'react-native';

import { SectionCard } from '@car/ui';

export default function TripsTab(): JSX.Element {
  return (
    <View className="flex-1 bg-cream-50 px-5 py-12">
      <Text className="text-2xl font-bold text-primary-900">Viajes</Text>
      <Text className="mt-2 text-sm text-gray-600">Activos, en curso y completados.</Text>

      <SectionCard title="Tus recorridos">
        <Link href="/trips/history" className="text-sm font-semibold text-primary-700">
          Ver historial
        </Link>
        <Link href="/trips/in-progress" className="mt-2 text-sm font-semibold text-primary-700">
          Viaje en curso
        </Link>
      </SectionCard>
    </View>
  );
}
