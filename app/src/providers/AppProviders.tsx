import { QueryClientProvider } from '@tanstack/react-query';
import type { PropsWithChildren } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { KeyboardDismissRoot } from '../components/KeyboardDismissRoot';
import { AppAnalyticsProvider } from '../lib/analytics';
import { queryClient } from '../lib/queryClient';
import { AppOverlayProvider } from './AppOverlayProvider';
import { PostHogScreenTracker } from './PostHogScreenTracker';

export function AppProviders({ children }: PropsWithChildren): JSX.Element {
  return (
    <SafeAreaProvider>
      <AppAnalyticsProvider>
        <PostHogScreenTracker />
        <QueryClientProvider client={queryClient}>
          <KeyboardDismissRoot>
            <AppOverlayProvider>{children}</AppOverlayProvider>
          </KeyboardDismissRoot>
        </QueryClientProvider>
      </AppAnalyticsProvider>
    </SafeAreaProvider>
  );
}
