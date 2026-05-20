import { Redirect, Stack, usePathname } from 'expo-router';
import { View } from 'react-native';

import { authColors } from '../../src/components/auth/PaperAuthFlow';
import { useAuthSession } from '../../src/lib/auth';

export default function AuthLayout(): JSX.Element {
  const { isAuthenticated, isPending } = useAuthSession();
  const pathname = usePathname();

  if (isPending) {
    return <View style={{ flex: 1, backgroundColor: authColors.app }} />;
  }

  if (isAuthenticated && pathname !== '/sign-up-email-code') {
    return <Redirect href="/(root)/(tabs)" />;
  }

  return <Stack screenOptions={{ animation: 'slide_from_right', headerShown: false }} />;
}
