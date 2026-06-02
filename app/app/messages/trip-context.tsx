import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '../../src/components/AppHeader';
import { tDynamic } from '../../src/i18n';

import { useThreads } from '../../src/lib/chat';
import { getCurrentNumberLocale } from '../../src/lib/i18n/format';

function formatTripDate(value: string | undefined): string {
  if (!value) {
    return '—';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return new Intl.DateTimeFormat(getCurrentNumberLocale(), {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export default function MessagesTripContextScreen(): JSX.Element {
  const router = useRouter();
  const { threadId } = useLocalSearchParams<{ threadId?: string }>();
  const insets = useSafeAreaInsets();

  const { data: threadsData } = useThreads();
  const thread = threadsData?.items.find((t) => t.id === threadId);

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

      <View style={{ gap: 8 }}>
        <Text
          className="text-2xl font-black text-primary-600 dark:text-dark-primary"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          {tDynamic('trips.tripDetails')}
        </Text>
        <Text
          className="text-body text-gray-600 dark:text-dark-secondary"
          style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
        >
          {tDynamic('messages.tripContextDescription')}
        </Text>
      </View>

      <View
        className="rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface p-4 dark:border-dark-border dark:bg-dark-surface"
        style={{ gap: 12 }}
      >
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
            {thread?.originCity ?? '—'}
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
            {thread?.destinationCity ?? '—'}
          </Text>
        </View>
        <View className="flex-row items-center justify-between">
          <Text
            className="text-sm font-bold text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            {tDynamic('offer.date')}
          </Text>
          <Text
            className="text-base font-extrabold text-primary-600 dark:text-dark-primary"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            {formatTripDate(thread?.departureAt)}
          </Text>
        </View>
        <View className="flex-row items-center justify-between">
          <Text
            className="text-sm font-bold text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            {tDynamic('messages.conversation')}
          </Text>
          <Text
            className="text-base font-extrabold text-primary-600 dark:text-dark-primary"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            {thread?.participantName ?? '—'}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}
