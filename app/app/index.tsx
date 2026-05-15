import { Redirect } from 'expo-router';
import { View } from 'react-native';

import { useFlowProgressStore } from '../src/store/flowProgress';
import { useSessionStore } from '../src/store/session';

export default function IndexScreen(): JSX.Element {
  const flowHydrated = useFlowProgressStore((state) => state.hydrated);
  // const accessToken = useSessionStore((state) => state.accessToken);
  const sessionHydrated = useSessionStore((state) => state.hydrated);

  if (!flowHydrated || !sessionHydrated) {
    return <View className="flex-1 bg-cream-50" />;
  }

  // TEMP: bypass auth to test home tab design
  return <Redirect href="/(root)/(tabs)" />;
}
