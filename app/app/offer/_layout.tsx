import { Redirect, Stack, usePathname } from 'expo-router';
import { View } from 'react-native';

import { useAuthSession } from '../../src/lib/auth';
import { useFlowProgressStore } from '../../src/store/flowProgress';

export default function OfferLayout(): JSX.Element {
  const { isAuthenticated, isPending } = useAuthSession();
  const offerStep = useFlowProgressStore((state) => state.offerStep);
  const pathname = usePathname();

  if (isPending) {
    return <View className="flex-1 bg-cream-50" />;
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/sign-up" />;
  }

  if (offerStep === 'review-pending' && pathname !== '/offer/review-pending') {
    return <Redirect href="/offer/review-pending" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
