import { Redirect, Stack } from 'expo-router';
import { View } from 'react-native';

import { useSessionStore } from '../../src/store/session';

export default function RootAppLayout(): JSX.Element {
  const accessToken = useSessionStore((state) => state.accessToken);
  const hydrated = useSessionStore((state) => state.hydrated);

  if (!hydrated) {
    return <View className="flex-1 bg-brand-50" />;
  }

  if (!accessToken) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
