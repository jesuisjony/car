import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SecondaryButton } from '@car/ui';

import { AppHeader } from '../../src/components/AppHeader';
import { tDynamic } from '../../src/i18n';
import { getCurrentNumberLocale } from '../../src/lib/i18n/format';
import { useTrip } from '../../src/lib/trips';

export default function TripsReceiptsScreen(): JSX.Element {
  const router = useRouter();
  const { tripId } = useLocalSearchParams<{ tripId: string | string[] }>();
  const insets = useSafeAreaInsets();
  const resolvedTripId = Array.isArray(tripId) ? (tripId[0] ?? '') : (tripId ?? '');
  const { data, isLoading } = useTrip(resolvedTripId);
  const trip = data?.trip;

  if (!resolvedTripId) {
    return <ReceiptErrorState onBackPress={() => router.back()} topPadding={insets.top + 24} />;
  }

  if (isLoading) {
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

  if (!trip) {
    return <ReceiptErrorState onBackPress={() => router.back()} topPadding={insets.top + 24} />;
  }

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

      <View className="items-center" style={{ gap: 8 }}>
        <Text
          className="text-2xl font-black text-primary-600 dark:text-dark-primary"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          Recibo
        </Text>
        <Text
          className="text-sm text-gray-500 dark:text-dark-tertiary"
          style={{ fontFamily: 'PlusJakartaSans-Regular' }}
        >
          {trip.date} · {trip.currency} {trip.price.toLocaleString(getCurrentNumberLocale())}
        </Text>
      </View>

      <View
        className="rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface p-4"
        style={{ gap: 12 }}
      >
        <View className="flex-row items-center justify-between">
          <Text
            className="text-sm font-bold text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            {tDynamic('trips.trip')}
          </Text>
          <Text
            className="text-base font-extrabold text-primary-600 dark:text-dark-primary"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            {trip.origin} → {trip.destination}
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
        <View className="flex-row items-center justify-between">
          <Text
            className="text-sm font-bold text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            {tDynamic('payments.paymentMethod')}
          </Text>
          <Text
            className="text-base font-extrabold text-primary-600 dark:text-dark-primary"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            {tDynamic('payments.cardMasked', { last4: '4242' })}
          </Text>
        </View>
        <View className="flex-row items-center justify-between border-t border-gray-200 dark:border-dark-border pt-3">
          <Text
            className="text-sm font-bold text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            Total
          </Text>
          <Text
            className="text-lg font-black text-primary-600 dark:text-dark-primary"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {trip.currency} {trip.price.toLocaleString(getCurrentNumberLocale())}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

function ReceiptErrorState({
  onBackPress,
  topPadding,
}: {
  onBackPress: () => void;
  topPadding: number;
}): JSX.Element {
  return (
    <View
      className="flex-1 items-center justify-center bg-cream-50 px-6 dark:bg-dark-bg"
      style={{ gap: 16, paddingTop: topPadding }}
    >
      <Text
        className="text-center text-base font-bold text-gray-500 dark:text-dark-tertiary"
        style={{ fontFamily: 'PlusJakartaSans-Bold', lineHeight: 22 }}
      >
        {tDynamic('common.errorGeneric')}
      </Text>
      <SecondaryButton label={tDynamic('common.back')} size="md" onPress={onBackPress} />
    </View>
  );
}
