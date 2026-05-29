import { useLocalSearchParams } from 'expo-router';

import { RequestTripDetailScreen } from '../../../src/components/request/RequestTransportDetailScreen';

export default function RequestTripRoute(): JSX.Element {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();

  return <RequestTripDetailScreen tripId={tripId ?? ''} />;
}
