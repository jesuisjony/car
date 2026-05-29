import { Stack } from 'expo-router';
import { useEffect } from 'react';

import { useFlowProgressStore } from '../../src/store/flowProgress';

export default function RequestLayout(): JSX.Element {
  const setPreferredExperience = useFlowProgressStore((state) => state.setPreferredExperience);

  useEffect(() => {
    setPreferredExperience('request');
  }, [setPreferredExperience]);

  return (
    <Stack screenOptions={{ animation: 'slide_from_right', headerShown: false }}>
      <Stack.Screen name="index" options={{ animation: 'none' }} />
      <Stack.Screen name="results" options={{ animation: 'none' }} />
      <Stack.Screen name="trips/[tripId]" options={{ animation: 'none' }} />
    </Stack>
  );
}
