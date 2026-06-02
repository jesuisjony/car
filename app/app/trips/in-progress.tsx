import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton, SecondaryButton } from '@car/ui';

import { AppHeader } from '../../src/components/AppHeader';
import { tDynamic } from '../../src/i18n';
import { formatTripRouteCities, useActiveTrip } from '../../src/lib/trips';

export default function TripInProgressScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data, isLoading } = useActiveTrip();
  const trip = data?.trip;

  return (
    <View
      className="flex-1 bg-cream-50 dark:bg-dark-bg px-6 dark:bg-dark-bg"
      style={{ paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <AppHeader onBackPress={() => router.back()} />

      <View className="flex-1 items-center justify-center" style={{ gap: 24 }}>
        <View className="flex size-24 items-center justify-center rounded-full bg-primary-100 dark:bg-dark-muted">
          <Text
            className="text-[40px] font-black text-primary-600 dark:text-dark-primary"
            style={{ fontFamily: 'PlusJakartaSans-Black' }}
          >
            →
          </Text>
        </View>

        <View className="items-center" style={{ gap: 8 }}>
          <Text
            className="text-center text-3xl font-black text-primary-600 dark:text-dark-primary"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {tDynamic('trips.inProgress')}
          </Text>
          <Text
            className="text-center text-body text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
          >
            {isLoading
              ? tDynamic('common.loading')
              : `${trip ? formatTripRouteCities(trip) : '—'} · ${tDynamic('trips.estimatedArrival')}: ${trip?.arrivalTime ?? '—'}`}
          </Text>
        </View>
      </View>

      <View style={{ gap: 12 }}>
        <PrimaryButton
          label={tDynamic('trips.viewDetails')}
          disabled={!trip?.id}
          onPress={() => trip?.id && router.push(`/trips/${trip.id}`)}
        />
        <SecondaryButton
          label={tDynamic('messages.contactDriver')}
          disabled={!trip?.driverId}
          onPress={() => trip?.driverId && router.push(`/messages/${trip.driverId}`)}
        />
      </View>
    </View>
  );
}
