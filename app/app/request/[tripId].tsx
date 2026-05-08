import { Link, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';

import { SectionCard } from '@car/ui';

import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function RequestTripDetailScreen(): JSX.Element {
  const params = useLocalSearchParams<{ tripId?: string }>();
  const tripId = params.tripId ?? 'trip';

  return (
    <FlowScaffoldScreen
      eyebrow="04f · Solicitar · Detalle"
      title="Detalle del viaje"
      description={`Viaje ${tripId} con conductor verificado.`}
      nextHref="/request/baggage"
      nextLabel="Solicitar este viaje"
      backHref="/request/results"
    >
      <SectionCard title="Punto de salida">
        <Text className="text-sm text-gray-700">Alto Palermo · 08:30</Text>
      </SectionCard>

      <Link href="/request/driver-profile" className="text-sm font-semibold text-primary-700">
        Ver perfil público del conductor
      </Link>
    </FlowScaffoldScreen>
  );
}
