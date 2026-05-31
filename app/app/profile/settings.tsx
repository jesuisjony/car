import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '../../src/components/AppHeader';
import { useLanguageStore, supportedLanguages, tDynamic } from '../../src/i18n';

import { signOut } from '../../src/lib/auth';

export default function ProfileSettingsScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // Using tDynamic to avoid deep instantiation error
  const currentCode = useLanguageStore((s) => s.code);
  const currentLang = supportedLanguages.find((l) => l.code === currentCode);

  const items = [
    {
      label: `${tDynamic('profile.language')} · ${currentLang?.nativeLabel ?? tDynamic('profile.defaultLanguageLabel')}`,
      onPress: () => router.push('/profile/language'),
    },
    { label: tDynamic('profile.editProfile'), onPress: () => router.push('/profile/edit') },
    {
      label: tDynamic('profile.verifications'),
      onPress: () => router.push('/profile/verifications'),
    },
    { label: tDynamic('profile.vehicle'), onPress: () => router.push('/profile/vehicle-brand') },
    {
      label: tDynamic('profile.luggagePreferences'),
      onPress: () => router.push('/profile/luggage-preferences'),
    },
    {
      label: tDynamic('profile.tripPreferences'),
      onPress: () => router.push('/profile/luggage-preferences'),
    },
    { label: tDynamic('profile.paymentMethods'), onPress: () => router.push('/payments/methods') },
    { label: tDynamic('profile.wallet'), onPress: () => router.push('/payments/wallet') },
    { label: tDynamic('profile.signOut'), onPress: () => void signOut() },
  ];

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
      <AppHeader title={tDynamic('settings.title')} onBackPress={() => router.back()} />

      <View className="rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface overflow-hidden">
        {items.map((item, i) => (
          <Pressable
            key={i}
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
    </ScrollView>
  );
}
