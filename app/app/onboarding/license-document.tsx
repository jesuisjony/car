import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OnboardingHeader, OnboardingProgressBar } from '../../src/components/onboarding';
import { tDynamic } from '../../src/i18n';

export default function LicenseDocumentScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 bg-cream-50 dark:bg-dark-bg px-6"
      style={{ paddingTop: insets.top + 10, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <OnboardingHeader
          stepText={tDynamic('auth.stepOf', { step: 2, total: 3 })}
          onBackPress={() => router.back()}
        />
        <OnboardingProgressBar step={2} total={3} />

        <View className="self-start rounded-full bg-accent-100 dark:bg-dark-muted px-3 py-1.5">
          <Text
            className="text-xs font-semibold tracking-widest text-accent-700 dark:text-dark-primary"
            style={{ fontFamily: 'PlusJakartaSans-SemiBold' }}
          >
            {tDynamic('verification.driverLicense').toUpperCase()}
          </Text>
        </View>

        <View style={{ gap: 8 }}>
          <Text
            className="text-[26px] font-bold text-primary-600 dark:text-dark-primary"
            style={{ fontFamily: 'PlusJakartaSans-Bold', lineHeight: 32 }}
          >
            {tDynamic('onboarding.argentineLicenseTitle')}
          </Text>
          <Text
            className="text-body text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 23 }}
          >
            {tDynamic('offer.licenseFrontSubtitle')}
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
              {tDynamic('offer.licenseFront')}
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
              {tDynamic('offer.alignLicenseHere')}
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
          className="text-base font-semibold text-white"
          style={{ fontFamily: 'PlusJakartaSans-SemiBold' }}
        >
          {tDynamic('common.continue')}
        </Text>
      </Pressable>
    </View>
  );
}
