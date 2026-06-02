import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '../../src/components/AppHeader';
import { tDynamic } from '../../src/i18n';

import { useTrip } from '../../src/lib/trips';

export default function TripsRatingScreen(): JSX.Element {
  const router = useRouter();
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const insets = useSafeAreaInsets();
  const [rating, setRating] = useState(0);
  const { data, isLoading } = useTrip(tripId);
  const trip = data?.trip;

  if (isLoading || !trip) {
    return (
      <View
        className="flex-1 items-center justify-center bg-cream-50"
        style={{ paddingTop: insets.top + 24 }}
      >
        <Text
          className="text-base font-bold text-gray-500 dark:text-dark-tertiary"
          style={{ fontFamily: 'PlusJakartaSans-Bold' }}
        >
          {tDynamic('common.loading')}
        </Text>
      </View>
    );
  }

  return (
    <View
      className="flex-1 bg-cream-50 dark:bg-dark-bg px-6"
      style={{ paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <AppHeader onBackPress={() => router.back()} />

        <View className="items-center" style={{ gap: 12 }}>
          <View className="flex size-16 items-center justify-center rounded-full border-2 border-primary-600 dark:border-dark-primary dark:border-dark-primary bg-primary-100">
            <Text
              className="text-xl font-black text-primary-600 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            >
              {trip.driverInitials}
            </Text>
          </View>
          <Text
            className="text-xl font-black text-primary-600 dark:text-dark-primary"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {tDynamic('trips.rateTripWithDriver', {
              driver: trip.driverName?.split(' ')[0] ?? tDynamic('request.theDriver'),
            })}
          </Text>
        </View>

        <View className="flex-row items-center justify-center" style={{ gap: 8 }}>
          {[1, 2, 3, 4, 5].map((s) => (
            <Pressable key={s} onPress={() => setRating(s)}>
              <Text
                className={`text-4xl ${s <= rating ? 'text-gray-500' : 'text-gray-200'}`}
                style={{ fontFamily: 'PlusJakartaSans-Black' }}
              >
                ★
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View className="flex-1" />

      <Pressable
        disabled={rating === 0}
        onPress={() => router.replace('/(root)/(tabs)')}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600 disabled:opacity-40"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          {tDynamic('common.confirm')}
        </Text>
      </Pressable>
    </View>
  );
}
