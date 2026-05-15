import '../global.css';

import { Stack } from 'expo-router';
import { useEffect } from 'react';

import { AppProviders } from '../src/providers/AppProviders';
import { PostHogScreenTracker } from '../src/providers/PostHogScreenTracker';
import { hydrateFlowProgressStore } from '../src/store/flowProgress';
import { hydrateSessionStore } from '../src/store/session';

export default function RootLayout(): JSX.Element {
  useEffect(() => {
    void hydrateSessionStore();
    void hydrateFlowProgressStore();
  }, []);

  return (
    <AppProviders>
      <PostHogScreenTracker />
      <Stack screenOptions={{ headerShown: false }} />
    </AppProviders>
  );
}
