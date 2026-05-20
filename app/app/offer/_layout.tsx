import { Redirect, Stack, usePathname } from 'expo-router';
import { View } from 'react-native';

import { offerColors } from '../../src/components/offer/PaperOfferFlow';
import { useAuthSession } from '../../src/lib/auth';
import { useFlowProgressStore } from '../../src/store/flowProgress';

export default function OfferLayout(): JSX.Element {
  const { isAuthenticated, isPending } = useAuthSession();
  const offerStep = useFlowProgressStore((state) => state.offerStep);
  const pathname = usePathname();

  if (isPending) {
    return <View style={{ flex: 1, backgroundColor: offerColors.app }} />;
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/sign-up" />;
  }

  if (offerStep === 'review-pending' && pathname !== '/offer/review-pending') {
    return <Redirect href="/offer/review-pending" />;
  }

  return (
    <Stack screenOptions={{ animation: 'slide_from_right', headerShown: false }}>
      <Stack.Screen
        name="origin"
        options={{ presentation: 'transparentModal', animation: 'fade' }}
      />
      <Stack.Screen
        name="destination"
        options={{ presentation: 'transparentModal', animation: 'fade' }}
      />
      <Stack.Screen name="stop" options={{ presentation: 'transparentModal', animation: 'fade' }} />
      <Stack.Screen
        name="add-funds-sheet"
        options={{ presentation: 'transparentModal', animation: 'fade' }}
      />
      <Stack.Screen
        name="payment-method-sheet"
        options={{ presentation: 'transparentModal', animation: 'fade' }}
      />
      <Stack.Screen
        name="add-card-sheet"
        options={{ presentation: 'transparentModal', animation: 'fade' }}
      />
      <Stack.Screen
        name="bank-details-sheet"
        options={{ presentation: 'transparentModal', animation: 'fade' }}
      />
    </Stack>
  );
}
