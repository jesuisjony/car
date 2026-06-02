import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OnboardingHeader, OnboardingProgressBar } from '../../src/components/onboarding';
import { tDynamic } from '../../src/i18n';

export default function IdBackScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 bg-cream-50 dark:bg-dark-bg px-6"
      style={{ paddingTop: insets.top + 10, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <OnboardingHeader
          stepText={tDynamic('auth.stepOf', { step: 5, total: 6 })}
          onBackPress={() => router.back()}
        />
        <OnboardingProgressBar step={5} total={6} />

        <View style={{ gap: 8, marginTop: 16 }}>
          <Text
            className="text-[31px] font-black text-primary-600 dark:text-dark-primary"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 37,
            }}
          >
            {tDynamic('onboarding.documentBackTitle')}
          </Text>
          <Text
            className="text-body text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 23 }}
          >
            {tDynamic('onboarding.documentBackSubtitle')}
          </Text>
        </View>
      </View>

      <View className="flex-1" style={{ gap: 24, marginTop: 24 }}>
        <View
          className="flex-col justify-between rounded-[20px] border-2 border-primary-600 dark:border-dark-primary dark:border-dark-primary bg-white dark:bg-dark-surface p-6"
          style={{ flex: 1, minHeight: 240 }}
        >
          <View className="flex-row items-center justify-between">
            <Text
              className="text-sm font-extrabold text-primary-600 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              {tDynamic('onboarding.documentBack')}
            </Text>
            <View className="flex size-[38px] items-center justify-center rounded-full border border-accent-200 bg-accent-100 dark:bg-dark-muted">
              <Text
                className="text-lg font-extrabold text-primary-600 dark:text-dark-primary"
                style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
              >
                ↑
              </Text>
            </View>
          </View>

          <View className="items-center justify-center rounded-xl border-2 border-dashed border-gray-500 py-10">
            <Text
              className="text-body font-extrabold text-primary-600 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              {tDynamic('onboarding.alignBackHere')}
            </Text>
          </View>
        </View>

        <View className="rounded-xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface p-4">
          <View className="h-13 items-center justify-center rounded-[14px] bg-primary-50 dark:bg-dark-muted">
            <Text
              className="text-sm font-extrabold text-primary-600 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              {tDynamic('onboarding.uploadImage')}
            </Text>
          </View>
        </View>
      </View>

      <Pressable
        onPress={() => router.push('/onboarding/id-selfie')}
        className="mt-6 h-[52px] items-center justify-center rounded-2xl bg-primary-600"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          {tDynamic('common.continue')}
        </Text>
      </Pressable>
    </View>
  );
}
