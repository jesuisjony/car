import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '../../src/components/AppHeader';
import {
  changeAppLanguage,
  supportedLanguages,
  useLanguageStore,
  tDynamic,
  type LanguageCode,
} from '../../src/i18n';

export default function LanguageScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // Using tDynamic to avoid deep instantiation error
  const currentCode = useLanguageStore((s) => s.code);

  const handleSelect = async (code: LanguageCode) => {
    if (code === currentCode) {
      router.back();
      return;
    }

    await changeAppLanguage(code);
    router.back();
  };

  return (
    <ScrollView
      testID="profile-language-screen"
      className="flex-1 bg-cream-50 dark:bg-dark-bg"
      contentContainerStyle={{
        paddingTop: insets.top + 24,
        paddingBottom: Math.max(insets.bottom, 16) + 32,
        paddingHorizontal: 24,
        gap: 12,
      }}
    >
      <AppHeader title={tDynamic('profile.language')} onBackPress={() => router.back()} />

      <View className="rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface overflow-hidden">
        {supportedLanguages.map((lang, index) => {
          const isActive = lang.code === currentCode;
          return (
            <Pressable
              testID={`profile-language-option-${lang.code}`}
              key={lang.code}
              onPress={() => void handleSelect(lang.code)}
              className={`h-14 flex-row items-center justify-between px-4 ${
                index < supportedLanguages.length - 1
                  ? 'border-b border-gray-200 dark:border-dark-border'
                  : ''
              }`}
            >
              <View>
                <Text
                  className={`text-base font-bold ${isActive ? 'text-primary-700 dark:text-dark-primary' : 'text-primary-600 dark:text-dark-primary'}`}
                  style={{ fontFamily: 'PlusJakartaSans-Bold' }}
                >
                  {lang.nativeLabel}
                </Text>
                <Text className="text-xs text-gray-500 dark:text-dark-tertiary">{lang.label}</Text>
              </View>
              {isActive ? (
                <Text className="text-xl text-primary-700 dark:text-dark-primary">✓</Text>
              ) : (
                <Text className="text-xl text-gray-400 dark:text-dark-tertiary">›</Text>
              )}
            </Pressable>
          );
        })}
      </View>

      <Text className="px-1 text-xs text-gray-500 dark:text-dark-tertiary">
        {tDynamic('common.continue')} — {tDynamic('profile.languageSelectorTitle')}
      </Text>
    </ScrollView>
  );
}
