import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '../../src/components/AppHeader';
import { getCurrentNumberLocale } from '../../src/lib/i18n/format';
import { tDynamic } from '../../src/i18n';

import { TopGlassScrollOverlay, topGlassScrollPaddingTop } from '../../src/components/GlassChrome';
import { getBottomTabScrollPadding } from '../../src/components/layout/BottomTabScrollSpacer';
import { formatTripRouteCities, useTripsUpcoming } from '../../src/lib/trips';

export default function TripsUpcomingScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // tDynamic is used for all translations in this file (avoids deep type issues)
  const { data, isLoading } = useTripsUpcoming();
  const trips = data?.items ?? [];

  return (
    <View className="flex-1 bg-cream-50 dark:bg-dark-bg">
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: topGlassScrollPaddingTop(insets.top),
          paddingBottom: getBottomTabScrollPadding(insets.bottom),
          paddingHorizontal: 24,
          gap: 16,
        }}
      >
        <AppHeader onBackPress={router.canGoBack() ? () => router.back() : undefined} />

        {isLoading ? (
          <Text
            className="text-center text-base font-bold text-gray-500 dark:text-dark-tertiary"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            {tDynamic('common.loading')}
          </Text>
        ) : null}

        <View style={{ gap: 12 }}>
          {trips.map((t) => (
            <Pressable
              key={t.id}
              onPress={() => router.push(`/trips/${t.id}`)}
              className="rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface p-4 dark:border-dark-border dark:bg-dark-surface"
            >
              <View className="flex-row items-start justify-between">
                <View style={{ gap: 4, flex: 1 }}>
                  <Text
                    className="text-base font-extrabold text-primary-600 dark:text-dark-primary"
                    style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
                  >
                    {formatTripRouteCities(t)}
                  </Text>
                  <Text
                    className="text-sm text-gray-500 dark:text-dark-tertiary"
                    style={{ fontFamily: 'PlusJakartaSans-Regular' }}
                  >
                    {t.date} · {t.departureTime}
                  </Text>
                  <Text
                    className="text-xs text-gray-500 dark:text-dark-tertiary"
                    style={{ fontFamily: 'PlusJakartaSans-Regular' }}
                  >
                    {t.driverName}
                  </Text>
                </View>
                <View className="items-end" style={{ gap: 4 }}>
                  <View className="rounded-full bg-accent-100 dark:bg-dark-muted px-3 py-1 dark:bg-accent-200">
                    <Text
                      className="text-xs font-extrabold text-accent-700 dark:text-dark-inverse"
                      style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
                    >
                      Confirmado
                    </Text>
                  </View>
                  <Text
                    className="text-sm font-bold text-primary-600 dark:text-dark-primary"
                    style={{ fontFamily: 'PlusJakartaSans-Bold' }}
                  >
                    {t.currency} {t.price.toLocaleString(getCurrentNumberLocale())}
                  </Text>
                </View>
              </View>
            </Pressable>
          ))}
          {trips.length === 0 && !isLoading ? (
            <Text
              className="text-center text-base font-bold text-gray-500 dark:text-dark-tertiary"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              {tDynamic('trips.noUpcoming')}
            </Text>
          ) : null}
        </View>
      </ScrollView>

      <TopGlassScrollOverlay title={tDynamic('trips.upcoming')} />
    </View>
  );
}
