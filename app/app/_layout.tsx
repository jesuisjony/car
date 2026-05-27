import '../global.css';

import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';

import { DevScreenFileOverlay } from '../src/components/dev/DevScreenFileOverlay';
import { AppProviders } from '../src/providers/AppProviders';
import { hydrateFlowProgressStore } from '../src/store/flowProgress';

export default function RootLayout(): JSX.Element {
  const [isDevScreenOverlayVisible, setIsDevScreenOverlayVisible] = useState(false);
  const [fontsLoaded] = useFonts({
    'PlusJakartaSans-Regular': PlusJakartaSans_400Regular,
    'PlusJakartaSans-Medium': PlusJakartaSans_500Medium,
    'PlusJakartaSans-SemiBold': PlusJakartaSans_600SemiBold,
    'PlusJakartaSans-Bold': PlusJakartaSans_700Bold,
    'PlusJakartaSans-ExtraBold': PlusJakartaSans_800ExtraBold,
    'PlusJakartaSans-Black': PlusJakartaSans_800ExtraBold,
  });

  useEffect(() => {
    void hydrateFlowProgressStore();
  }, []);

  if (!fontsLoaded) {
    return <></>;
  }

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
