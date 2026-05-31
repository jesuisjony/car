import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '../../src/components/AppHeader';
import { TopGlassScrollOverlay, topGlassScrollPaddingTop } from '../../src/components/GlassChrome';
import { formatTripRouteCities, useTripsHistory, type TripItem } from '../../src/lib/trips';
import { getCurrentNumberLocale } from '../../src/lib/i18n/format';
import { tDynamic } from '../../src/i18n';

function tripAmountDynamic(trip: TripItem): string {
  return `${trip.currency} ${trip.price.toLocaleString(getCurrentNumberLocale())}`;
}

function signedTripAmountDynamic(trip: TripItem): string {
  return `+ ${tripAmountDynamic(trip)}`;
}

function sumTrips(trips: TripItem[]): number {
  return trips.reduce((total, trip) => total + trip.price, 0);
}

export default function TripsHistoryScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // tDynamic in use
  const { data, isLoading } = useTripsHistory();
  const trips = data?.items ?? [];
  const todayTrip = trips[0];
  const olderTrips = trips.slice(1);
  const monthBalance = sumTrips(trips);

  return (
    <View className="flex-1 bg-cream-50 dark:bg-dark-bg">
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: topGlassScrollPaddingTop(insets.top),
          paddingBottom: Math.max(insets.bottom, 16) + 32,
          paddingHorizontal: 24,
          gap: 18,
        }}
      >
        <AppHeader onBackPress={() => router.back()} />

        <View className="flex-row items-center justify-between">
          <View className="max-w-[250px]" style={{ gap: 8 }}>
            <Text
              className="text-[30px] font-black text-primary-600 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            >
              {tDynamic('trips.history')}
            </Text>
            <Text
              className="text-sm font-semibold text-gray-600 dark:text-dark-secondary"
              style={{ fontFamily: 'PlusJakartaSans-SemiBold', lineHeight: 21 }}
            >
              {tDynamic('trips.historySubtitle')}
            </Text>
          </View>
          <View className="size-11 items-center justify-center rounded-full bg-white dark:bg-dark-surface">
            <Text className="text-xl font-black text-primary-600 dark:text-dark-primary">≡</Text>
          </View>
        </View>

        <View className="flex-row" style={{ gap: 10 }}>
          {[tDynamic('trips.all'), tDynamic('trips.driver'), tDynamic('trips.passenger')].map(
            (filter, index) => (
              <View
                key={filter}
                className={`h-10 items-center justify-center rounded-full px-4 ${
                  index === 0
                    ? 'bg-primary-600 dark:bg-dark-action'
                    : 'border border-gray-200 dark:border-dark-border bg-white dark:border-dark-border dark:bg-dark-surface'
                }`}
              >
                <Text
                  className={`text-xs font-extrabold ${
                    index === 0
                      ? 'text-white dark:text-dark-inverse'
                      : 'text-gray-700 dark:text-dark-secondary'
                  }`}
                >
                  {filter}
                </Text>
              </View>
            ),
          )}
        </View>

        <View
          className="flex-row items-center justify-between rounded-[22px] border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface px-4 py-4 dark:border-dark-action dark:bg-dark-action"
          style={{ gap: 14 }}
        >
          <View style={{ gap: 3, flex: 1 }}>
            <Text className="text-xs font-black uppercase tracking-widest text-gray-500 dark:text-dark-inverse">
              {tDynamic('dates.may')}
            </Text>
            <Text className="text-base font-black text-primary-600 dark:text-dark-inverse">
              {tDynamic('trips.completedCount', { count: trips.length || 0 })}
            </Text>
          </View>
          <View className="items-end" style={{ gap: 3 }}>
            <Text className="text-xs font-black text-gray-500 dark:text-dark-inverse">
              {tDynamic('payments.balance')}
            </Text>
            <Text className="text-lg font-black text-primary-600 dark:text-dark-inverse">
              ARS {monthBalance.toLocaleString(getCurrentNumberLocale())}
            </Text>
          </View>
        </View>

        {isLoading ? (
          <Text
            className="text-center text-base font-bold text-gray-500 dark:text-dark-tertiary"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            {tDynamic('common.loading')}
          </Text>
        ) : null}

        <View style={{ gap: 12 }}>
          {todayTrip ? (
            <>
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-black uppercase tracking-widest text-gray-500 dark:text-dark-tertiary">
                  {tDynamic('common.today')}
                </Text>
                <Text className="text-xs font-black text-success dark:text-accent-200">
                  {signedTripAmountDynamic(todayTrip)}
                </Text>
              </View>
              <HistoryRow trip={todayTrip} onPress={() => router.push(`/trips/${todayTrip.id}`)} />
            </>
          ) : null}

          {olderTrips.length ? (
            <>
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-black uppercase tracking-widest text-gray-500 dark:text-dark-tertiary">
                  {tDynamic('dates.yesterday')}
                </Text>
                <Text className="text-xs font-black text-success dark:text-accent-200">
                  + ARS {sumTrips(olderTrips).toLocaleString(getCurrentNumberLocale())}
                </Text>
              </View>
              <View className="rounded-[22px] border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface px-4 dark:border-dark-border dark:bg-dark-surface">
                {olderTrips.map((trip, index) => (
                  <HistoryRow
                    key={trip.id}
                    trip={trip}
                    grouped
                    isLast={index === olderTrips.length - 1}
                    onPress={() => router.push(`/trips/${trip.id}`)}
                  />
                ))}
              </View>
            </>
          ) : null}
          {trips.length === 0 && !isLoading ? (
            <View className="rounded-[22px] border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface p-5 dark:border-dark-border dark:bg-dark-surface">
              <Text className="text-center text-base font-bold text-gray-500 dark:text-dark-tertiary">
                {tDynamic('trips.noHistory')}
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <TopGlassScrollOverlay title={tDynamic('trips.history')} />
    </View>
  );
}

function HistoryRow({
  trip,
  grouped = false,
  isLast = false,
  onPress,
}: {
  trip: TripItem;
  grouped?: boolean;
  isLast?: boolean;
  onPress: () => void;
}): JSX.Element {
  return (
    <Pressable
      onPress={onPress}
      className={
        grouped
          ? `flex-row items-center py-4 ${isLast ? '' : 'border-b border-gray-200 dark:border-dark-border'}`
          : 'flex-row items-center rounded-[22px] border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface p-4 dark:border-dark-border dark:bg-dark-surface'
      }
      style={{ gap: 12 }}
    >
      <View className="size-11 items-center justify-center rounded-full bg-accent-100 dark:bg-dark-muted">
        <Text className="text-lg font-black text-primary-600 dark:text-dark-primary">✓</Text>
      </View>
      <View className="flex-1" style={{ gap: 4 }}>
        <Text
          className="text-base font-black text-primary-600 dark:text-dark-primary"
          numberOfLines={1}
        >
          {formatTripRouteCities(trip)}
        </Text>
        <Text className="text-sm font-semibold text-gray-500 dark:text-dark-tertiary">
          {trip.departureTime} · {trip.duration} ·{' '}
          {trip.driverName ? tDynamic('trips.passenger') : tDynamic('trips.driver')}
        </Text>
      </View>
      <View className="items-end" style={{ gap: 3 }}>
        <Text className="text-sm font-black text-primary-600 dark:text-dark-primary">
          {tripAmountDynamic(trip)}
        </Text>
        <Text className="text-xs font-bold text-gray-500 dark:text-dark-tertiary">
          {trip.status === 'completed' ? 'Pagado' : 'Pendiente'}
        </Text>
      </View>
    </Pressable>
  );
}
