import { Redirect, Stack } from 'expo-router';
import { View } from 'react-native';

import { useAuthSession } from '../../src/lib/auth';

export default function OnboardingLayout(): JSX.Element {
  const { isAuthenticated, isPending } = useAuthSession();

  if (isPending) {
    return <View className="flex-1 bg-cream-50 dark:bg-dark-bg" />;
  }

  if (!isAuthenticated) {
    return (
      <Redirect
        href={{
          pathname: '/(auth)',
          params: { intent: 'verification', next: '/onboarding/license-argentina' },
        }}
      />
    );
  }

  return (
    <View className="flex-1 bg-bg dark:bg-dark-bg">
      <Stack screenOptions={{ animation: 'slide_from_right', headerShown: false }} />
    </View>
  );
}
