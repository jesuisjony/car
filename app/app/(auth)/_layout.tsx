import { designTokens } from '@car/ui';
import { Redirect, Stack, useLocalSearchParams, usePathname } from 'expo-router';
import { View } from 'react-native';

import { AuthFlowThemeProvider } from '../../src/components/auth/PaperAuthFlow';
import { useResolvedAppTheme } from '../../src/lib/themeColors';
import { useAuthSession } from '../../src/lib/auth';

export default function AuthLayout(): JSX.Element {
  const { isAuthenticated, isPending } = useAuthSession();
  const pathname = usePathname();
  const params = useLocalSearchParams<{ mode?: string; phase?: string }>();
  const theme = useResolvedAppTheme();

  if (isPending) {
    return <View style={{ flex: 1, backgroundColor: designTokens[theme].app }} />;
  }

  const isProfileEditAuthFlow =
    params.mode === 'profile-email' ||
    params.mode === 'profile-phone' ||
    params.phase === 'profile-email';

  if (isAuthenticated && pathname !== '/sign-up-email-code' && !isProfileEditAuthFlow) {
    return <Redirect href="/(root)/(tabs)" />;
  }

  return (
    <AuthFlowThemeProvider>
      <View className="flex-1 bg-bg dark:bg-dark-bg">
        <Stack screenOptions={{ animation: 'slide_from_right', headerShown: false }} />
      </View>
    </AuthFlowThemeProvider>
  );
}
