import { Stack } from 'expo-router';
import { useEffect } from 'react';

import { useFlowProgressStore } from '../../src/store/flowProgress';

export default function RequestLayout(): JSX.Element {
  const setPreferredExperience = useFlowProgressStore((state) => state.setPreferredExperience);

  useEffect(() => {
    setPreferredExperience('request');
  }, [setPreferredExperience]);

  return <Stack screenOptions={{ headerShown: false }} />;
}
