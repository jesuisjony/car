import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '../../src/components/AppHeader';
import { tDynamic } from '../../src/i18n';

import { getVerificationItemLabel, useCurrentUser, useUserVerifications } from '../../src/lib/user';

export default function ProfileVerificationsScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: userData } = useCurrentUser();
  const userId = userData?.user?.id;
  const { data, isLoading } = useUserVerifications(userId ?? '');
  const verifications = data?.verifications ?? [];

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
      <View className="flex-row items-center justify-between">
        <AppHeader onBackPress={() => router.back()} />
        <Text
          className="text-body font-black text-primary-600 dark:text-dark-primary"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          {tDynamic('verification.verifications')}
        </Text>
        <View className="w-10" />
      </View>

      {isLoading ? (
        <Text
          className="text-center text-base font-bold text-gray-500 dark:text-dark-tertiary"
          style={{ fontFamily: 'PlusJakartaSans-Bold' }}
        >
          {tDynamic('common.loading')}
        </Text>
      ) : null}

      <View className="rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface overflow-hidden">
        {verifications.map((v, i) => (
          <View
            key={i}
            className={`h-14 flex-row items-center justify-between px-4 ${
              i < verifications.length - 1 ? 'border-b border-gray-200 dark:border-dark-border' : ''
            }`}
          >
            <Text
              className="text-base font-bold text-primary-600 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              {getVerificationItemLabel(v)}
            </Text>
            <View className={`size-3 rounded-md ${v.done ? 'bg-primary' : 'bg-gray-300'}`} />
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
