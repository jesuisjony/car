import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '../../src/components/AppHeader';
import { useLanguageStore, supportedLanguages, tDynamic } from '../../src/i18n';

import { signOut } from '../../src/lib/auth';
import { getAppVersionLabel, getOtaRevision } from '../../src/lib/app-version';
import { isStaticDemoMode } from '../../src/lib/demoMode';
import { resetStaticDemoSessionAndData } from '../../src/lib/staticDemoApi';

export default function ProfileSettingsScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // Using tDynamic to avoid deep instantiation error
  const currentCode = useLanguageStore((s) => s.code);
  const currentLang = supportedLanguages.find((l) => l.code === currentCode);
  const appVersion = getAppVersionLabel();
  const otaRevision = getOtaRevision();
  const versionLabel =
    otaRevision !== null
      ? tDynamic('settings.versionWithOta', { version: appVersion, otaRevision })
      : tDynamic('settings.version', { version: appVersion });

  const items = [
    {
      key: 'language',
      label: `${tDynamic('profile.language')} · ${currentLang?.nativeLabel ?? tDynamic('profile.defaultLanguageLabel')}`,
      onPress: () => router.push('/profile/language'),
    },
    {
      key: 'edit-profile',
      label: tDynamic('profile.editProfile'),
      onPress: () => router.push('/profile/edit'),
    },
    {
      key: 'verifications',
      label: tDynamic('profile.verifications'),
      onPress: () => router.push('/profile/verifications'),
    },
    {
      key: 'vehicle',
      label: tDynamic('profile.vehicle'),
      onPress: () => router.push('/profile/vehicle-brand'),
    },
    {
      key: 'luggage-preferences',
      label: tDynamic('profile.luggagePreferences'),
      onPress: () => router.push('/profile/luggage-preferences'),
    },
    {
      key: 'trip-preferences',
      label: tDynamic('profile.tripPreferences'),
      onPress: () => router.push('/profile/trip-preferences'),
    },
    {
      key: 'payment-methods',
      label: tDynamic('profile.paymentMethods'),
      onPress: () => router.push('/payments/methods'),
    },
    {
      key: 'wallet',
      label: tDynamic('profile.wallet'),
      onPress: () => router.push('/payments/wallet'),
    },
    ...(isStaticDemoMode()
      ? [
          {
            key: 'reset-demo',
            label: tDynamic('profile.resetDemoData'),
            onPress: () => {
              resetStaticDemoSessionAndData();
              router.replace('/request');
            },
          },
        ]
      : []),
    { key: 'sign-out', label: tDynamic('profile.signOut'), onPress: () => void signOut() },
  ];

  return (
    <ScrollView
      testID="profile-settings-screen"
      className="flex-1 bg-cream-50 dark:bg-dark-bg"
      contentContainerStyle={{
        paddingTop: insets.top + 24,
        paddingBottom: Math.max(insets.bottom, 16) + 32,
        paddingHorizontal: 24,
        gap: 16,
      }}
    >
      <AppHeader title={tDynamic('settings.title')} onBackPress={() => router.back()} />

      <View className="rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface overflow-hidden">
        {items.map((item, i) => (
          <Pressable
            testID={`profile-settings-row-${item.key}`}
            key={item.key}
            onPress={item.onPress}
            className={`h-14 flex-row items-center justify-between px-4 ${
              i < items.length - 1 ? 'border-b border-gray-200 dark:border-dark-border' : ''
            }`}
          >
            <Text
              className="text-base font-bold text-primary-600 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              {item.label}
            </Text>
            <Text className="text-xl text-gray-400 dark:text-dark-tertiary">›</Text>
          </Pressable>
        ))}
      </View>

      <Text
        testID="profile-settings-version"
        className="text-center text-sm text-gray-500 dark:text-dark-tertiary"
        style={{ fontFamily: 'PlusJakartaSans-Regular' }}
      >
        {versionLabel}
      </Text>
    </ScrollView>
  );
}
