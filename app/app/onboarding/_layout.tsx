import { Redirect, Stack } from 'expo-router';
import { View } from 'react-native';

import { useAuthSession } from '../../src/lib/auth';

export default function OnboardingLayout(): JSX.Element {
  const { isAuthenticated, isPending } = useAuthSession();

  if (isPending) {
    return <View className="flex-1 bg-cream-50" />;
  }

  if (!isAuthenticated) {
    return <Redirect href="/request" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
