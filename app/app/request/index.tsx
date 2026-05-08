import { Link } from 'expo-router';
import { Pressable, Text } from 'react-native';

import { SectionCard } from '@car/ui';

import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function RequestIndexScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="04 · Request a Trip"
      title="Encontrá tu próximo viaje"
      description="Busca por origen, destino y fecha para ver conductores verificados."
      nextHref="/request/calendar"
      nextLabel="Buscar viajes"
      footerNote="Podés explorar sin cuenta. Te pedimos cuenta al momento de reservar."
    >
      <SectionCard title="Ruta sugerida">
        <Text className="text-sm text-gray-700">Palermo {'->'} Mar del Plata</Text>
        <Text className="mt-2 text-sm text-gray-600">Sábado 17 de mayo · 08:30</Text>
      </SectionCard>

      <Link href="/offer" asChild>
        <Pressable className="rounded-xl bg-primary-600 px-4 py-3">
          <Text className="text-center font-semibold text-white">Quiero ofrecer un viaje</Text>
        </Pressable>
      </Link>
    </FlowScaffoldScreen>
  );
}
