import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '@car/ui';

import { AppHeader } from '../../src/components/AppHeader';
import { tDynamic } from '../../src/i18n';
import { useActiveTrip } from '../../src/lib/trips';

export default function TripCompletedScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { tripId } = useLocalSearchParams<{ tripId?: string }>();
  const { data: activeData } = useActiveTrip();

  const resolvedTripId = tripId ?? activeData?.trip.id ?? '';

  return (
    <View
      className="flex-1 bg-cream-50 dark:bg-dark-bg px-6"
      style={{ paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <AppHeader onBackPress={() => router.back()} />

      <View className="flex-1 items-center justify-center" style={{ gap: 24 }}>
        <View className="flex size-24 items-center justify-center rounded-full bg-accent-100 dark:bg-dark-muted">
          <Text
            className="text-[40px] font-black text-success"
            style={{ fontFamily: 'PlusJakartaSans-Black' }}
          >
            ✓
          </Text>
        </View>

        <View className="items-center" style={{ gap: 8 }}>
          <Text
            className="text-center text-3xl font-black text-primary-600 dark:text-dark-primary"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {tDynamic('trips.tripCompleted')}
          </Text>
          <Text
            className="text-center text-body text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
          >
            {tDynamic('trips.tripCompletedThanks')}
          </Text>
        </View>
      </View>

      <PrimaryButton
        label={tDynamic('trips.rateTrip')}
        disabled={!resolvedTripId}
        onPress={() => resolvedTripId && router.push(`/request/rating?tripId=${resolvedTripId}`)}
      />
    </View>
  );
}
