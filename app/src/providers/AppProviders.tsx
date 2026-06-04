import { QueryClientProvider } from '@tanstack/react-query';
import { useEffect, type PropsWithChildren } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { KeyboardDismissRoot } from '../components/KeyboardDismissRoot';
import { DemoWebShell } from '../components/demo/DemoWebShell';
import { AppAnalyticsProvider } from '../lib/analytics';
import { queryClient } from '../lib/queryClient';
import { initI18n, useI18nReady } from '../i18n';
import { AppOverlayProvider } from './AppOverlayProvider';
import { PostHogScreenTracker } from './PostHogScreenTracker';
import { ThemeProvider } from './ThemeProvider';

export function AppProviders({ children }: PropsWithChildren): JSX.Element {
  const i18nReady = useI18nReady();

  useEffect(() => {
    void initI18n();
  }, []);

  if (!i18nReady) {
    return <SafeAreaProvider />;
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppAnalyticsProvider>
          <PostHogScreenTracker />
          <QueryClientProvider client={queryClient}>
            <KeyboardDismissRoot>
              <AppOverlayProvider>
                <DemoWebShell>{children}</DemoWebShell>
              </AppOverlayProvider>
            </KeyboardDismissRoot>
          </QueryClientProvider>
        </AppAnalyticsProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
