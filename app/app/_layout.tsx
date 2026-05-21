import '../global.css';

import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';

import { DevScreenFileOverlay } from '../src/components/dev/DevScreenFileOverlay';
import { AppProviders } from '../src/providers/AppProviders';
import { hydrateFlowProgressStore } from '../src/store/flowProgress';

export default function RootLayout(): JSX.Element {
  const [isDevScreenOverlayVisible, setIsDevScreenOverlayVisible] = useState(false);

  useEffect(() => {
    void hydrateFlowProgressStore();
  }, []);

  return (
    <AppProviders>
      <Stack screenOptions={{ animation: 'slide_from_right', headerShown: false }} />
      <DevScreenFileOverlay
        onClose={() => {
          setIsDevScreenOverlayVisible(false);
        }}
        onToggle={() => {
          setIsDevScreenOverlayVisible((currentValue) => !currentValue);
        }}
        visible={isDevScreenOverlayVisible}
      />
    </AppProviders>
  );
}
