import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '../../src/components/AppHeader';

import {
  getVerificationItemLabel,
  getVisibleVerificationItems,
  useUser,
  useUserVerifications,
} from '../../src/lib/user';
import { tDynamic } from '../../src/i18n';

export default function ProfilePublicDriverScreen(): JSX.Element {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const insets = useSafeAreaInsets();
  const { data: userData, isLoading } = useUser(id ?? '');
  const { data: verificationsData } = useUserVerifications(id ?? '');
  const user = userData?.user;
  const verifications = getVisibleVerificationItems(verificationsData?.verifications);

  if (isLoading || !user) {
    return (
      <View
        className="flex-1 items-center justify-center bg-cream-50 dark:bg-dark-bg"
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
    <ScrollView
      className="flex-1 bg-cream-50 dark:bg-dark-bg"
      contentContainerStyle={{
        paddingTop: insets.top + 24,
        paddingBottom: Math.max(insets.bottom, 16) + 32,
        paddingHorizontal: 24,
        gap: 24,
      }}
    >
      <AppHeader onBackPress={() => router.back()} />

      <View className="items-center" style={{ gap: 12 }}>
        <View className="flex size-20 items-center justify-center rounded-full border-2 border-primary-600 dark:border-dark-primary dark:border-dark-primary bg-primary-100 dark:border-dark-action dark:bg-dark-muted">
          <Text
            className="text-2xl font-black text-primary-600 dark:text-dark-primary"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {user.initials}
          </Text>
        </View>
        <View className="items-center" style={{ gap: 4 }}>
          <Text
            className="text-2xl font-black text-primary-600 dark:text-dark-primary"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {user.name}
          </Text>
          <Text
            className="text-sm text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Regular' }}
          >
            {tDynamic('profile.driverStats', { rating: user.rating, count: user.tripCount })}
          </Text>
        </View>
      </View>

      <View className="rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface p-4 dark:border-dark-border dark:bg-dark-surface">
        <Text
          className="text-base text-gray-700 dark:text-dark-secondary"
          style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 24 }}
        >
          {user.bio}
        </Text>
      </View>

      <View
        className="rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface p-4 dark:border-dark-border dark:bg-dark-surface"
        style={{ gap: 12 }}
      >
        <Text
          className="text-sm font-black tracking-widest text-gray-500 dark:text-dark-tertiary"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          VERIFICACIONES
        </Text>
        {verifications.map((v, i) => (
          <View key={i} className="flex-row items-center justify-between">
            <Text
              className="text-base font-bold text-primary-600 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              {getVerificationItemLabel(v)}
            </Text>
            <View
              className={`size-3 rounded-md ${
                v.done ? 'bg-primary dark:bg-dark-action' : 'bg-gray-300 dark:bg-dark-muted'
              }`}
            />
          </View>
        ))}
      </View>

      {user.vehicle ? (
        <View
          className="rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface p-4 dark:border-dark-border dark:bg-dark-surface"
          style={{ gap: 12 }}
        >
          <Text
            className="text-sm font-black tracking-widest text-gray-500 dark:text-dark-tertiary"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {tDynamic('verification.vehicle').toUpperCase()}
          </Text>
          <View className="flex-row items-center justify-between">
            <Text
              className="text-base font-bold text-gray-600 dark:text-dark-secondary"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              {user.vehicle.brand} {user.vehicle.model} {user.vehicle.year}
            </Text>
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}
