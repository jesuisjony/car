import { Redirect, useLocalSearchParams } from 'expo-router';

export default function LegacyRequestDetailRoute(): JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const routeId = id ?? '';

  if (!routeId) {
    return <Redirect href="/request" />;
  }

  return <Redirect href={`/request/trips/${routeId}`} />;
}
