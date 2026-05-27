import { Redirect } from 'expo-router';
import { View } from 'react-native';

import { useAuthSession } from '../src/lib/auth';
import { useFlowProgressStore } from '../src/store/flowProgress';

export default function IndexScreen(): JSX.Element {
  const flowHydrated = useFlowProgressStore((state) => state.hydrated);
  const { isAuthenticated, isPending } = useAuthSession();

  if (!flowHydrated || isPending) {
    return <View className="flex-1 bg-cream-50 dark:bg-dark-bg" />;
  }

  if (isAuthenticated) {
    return <Redirect href="/(root)/(tabs)" />;
  }

  return <Redirect href="/request" />;
}
