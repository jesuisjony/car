import { Redirect, Stack } from 'expo-router';
import { View } from 'react-native';

import { useAuthSession } from '../../src/lib/auth';

export default function RootAppLayout(): JSX.Element {
  const { isAuthenticated, isPending } = useAuthSession();

  if (isPending) {
    return <View className="flex-1 bg-bg dark:bg-dark-bg" />;
  }

  if (!isAuthenticated) {
    return <Redirect href="/request" />;
  }

  return <Stack screenOptions={{ animation: 'slide_from_right', headerShown: false }} />;
}
