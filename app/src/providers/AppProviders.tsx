import { QueryClientProvider } from '@tanstack/react-query';
import type { PropsWithChildren } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppAnalyticsProvider } from '../lib/analytics';
import { queryClient } from '../lib/queryClient';

export function AppProviders({ children }: PropsWithChildren): JSX.Element {
  return (
    <SafeAreaProvider>
      <AppAnalyticsProvider>
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </AppAnalyticsProvider>
    </SafeAreaProvider>
  );
}
