import { useLocalSearchParams } from 'expo-router';

import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function TripDetailScreen(): JSX.Element {
  const params = useLocalSearchParams<{ tripId?: string }>();

  return (
    <FlowScaffoldScreen
      eyebrow="05b · Detalle del viaje"
      title={`Detalle de viaje ${params.tripId ?? ''}`}
      description="Resumen de ruta, pasajeros, estado y acciones disponibles."
      backHref="/(root)/(tabs)/trips"
    />
  );
}
