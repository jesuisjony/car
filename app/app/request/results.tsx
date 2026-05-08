import { Link } from 'expo-router';
import { Text } from 'react-native';

import { SectionCard } from '@car/ui';

import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function RequestResultsScreen(): JSX.Element {
  return (
    <FlowScaffoldScreen
      eyebrow="04e · Solicitar · Resultados"
      title="Resultados disponibles"
      description="Elegí un viaje para ver detalles del conductor y condiciones."
      backHref="/request/destination"
    >
      <SectionCard title="Manuel Belgrano">
        <Text className="text-sm text-gray-700">Salida 08:30 · Llegada 13:10</Text>
        <Text className="mt-2 text-sm text-gray-700">2 asientos · ARS 18.500</Text>
        <Link href="/request/demo-trip" className="mt-3 text-sm font-semibold text-primary-700">
          Ver detalle
        </Link>
      </SectionCard>
    </FlowScaffoldScreen>
  );
}
