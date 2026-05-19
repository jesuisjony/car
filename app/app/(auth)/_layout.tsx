import { Redirect, Stack } from 'expo-router';
import { View } from 'react-native';

import { authColors } from '../../src/components/auth/PaperAuthFlow';
import { useAuthSession } from '../../src/lib/auth';

export default function AuthLayout(): JSX.Element {
  const { isAuthenticated, isPending } = useAuthSession();

  if (isPending) {
    return <View style={{ flex: 1, backgroundColor: authColors.app }} />;
  }

  if (isAuthenticated) {
    return <Redirect href="/(root)/(tabs)" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
