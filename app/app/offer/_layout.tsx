import { Redirect, Stack, usePathname } from 'expo-router';
import { View } from 'react-native';

import { useFlowProgressStore } from '../../src/store/flowProgress';
import { useSessionStore } from '../../src/store/session';

export default function OfferLayout(): JSX.Element {
  const accessToken = useSessionStore((state) => state.accessToken);
  const hydrated = useSessionStore((state) => state.hydrated);
  const offerStep = useFlowProgressStore((state) => state.offerStep);
  const pathname = usePathname();

  if (!hydrated) {
    return <View className="flex-1 bg-cream-50" />;
  }

  if (!accessToken) {
    return <Redirect href="/(auth)/sign-up" />;
  }

  if (offerStep === 'review-pending' && pathname !== '/offer/review-pending') {
    return <Redirect href="/offer/review-pending" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
