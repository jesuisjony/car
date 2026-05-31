import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '../../src/components/AppHeader';
import { tDynamic } from '../../src/i18n';

import { formatTripCityName, useActiveTrip } from '../../src/lib/trips';

export default function TripsActiveTripScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data, isLoading } = useActiveTrip();
  const trip = data?.trip;

  return (
    <ScrollView
      className="flex-1 bg-cream-50 dark:bg-dark-bg"
      contentContainerStyle={{
        paddingTop: insets.top + 24,
        paddingBottom: Math.max(insets.bottom, 16) + 32,
        paddingHorizontal: 24,
        gap: 16,
      }}
    >
      <AppHeader onBackPress={() => router.back()} />

      {isLoading || !trip ? (
        <Text
          className="text-center text-base font-bold text-gray-500 dark:text-dark-tertiary"
          style={{ fontFamily: 'PlusJakartaSans-Bold' }}
        >
          {tDynamic('common.loading')}
        </Text>
      ) : (
        <>
          <View
            className="rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface p-4 dark:border-dark-border dark:bg-dark-surface"
            style={{ gap: 12 }}
          >
            <View className="flex-row items-center justify-between">
              <Text
                className="text-sm font-bold text-gray-600 dark:text-dark-secondary"
                style={{ fontFamily: 'PlusJakartaSans-Bold' }}
              >
                {tDynamic('request.status')}
              </Text>
              <View className="rounded-full bg-accent-100 dark:bg-dark-muted px-3 py-1 dark:bg-accent-200">
                <Text
                  className="text-xs font-extrabold text-accent-700 dark:text-dark-inverse"
                  style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
                >
                  {tDynamic('trips.inProgress')}
                </Text>
              </View>
            </View>
            <View className="flex-row items-center justify-between">
              <Text
                className="text-sm font-bold text-gray-600 dark:text-dark-secondary"
                style={{ fontFamily: 'PlusJakartaSans-Bold' }}
              >
                {tDynamic('offer.origin')}
              </Text>
              <Text
                className="text-base font-extrabold text-primary-600 dark:text-dark-primary"
                style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
              >
                {formatTripCityName(trip.origin)}
              </Text>
            </View>
            <View className="flex-row items-center justify-between">
              <Text
                className="text-sm font-bold text-gray-600 dark:text-dark-secondary"
                style={{ fontFamily: 'PlusJakartaSans-Bold' }}
              >
                {tDynamic('offer.destination')}
              </Text>
              <Text
                className="text-base font-extrabold text-primary-600 dark:text-dark-primary"
                style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
              >
                {formatTripCityName(trip.destination)}
              </Text>
            </View>
            <View className="flex-row items-center justify-between">
              <Text
                className="text-sm font-bold text-gray-600 dark:text-dark-secondary"
                style={{ fontFamily: 'PlusJakartaSans-Bold' }}
              >
                {tDynamic('trips.driver')}
              </Text>
              <Text
                className="text-base font-extrabold text-primary-600 dark:text-dark-primary"
                style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
              >
                {trip.driverName}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => router.push('/trips/cancel')}
            className="h-[54px] items-center justify-center rounded-2xl border-2 border-gray-500 bg-white dark:border-dark-border dark:bg-dark-surface"
          >
            <Text
              className="text-base font-extrabold text-gray-500 dark:text-dark-secondary"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              {tDynamic('trips.cancelTrip')}
            </Text>
          </Pressable>
        </>
      )}
    </ScrollView>
  );
}
