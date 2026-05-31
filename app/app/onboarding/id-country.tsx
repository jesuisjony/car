import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OnboardingHeader, OnboardingProgressBar } from '../../src/components/onboarding';
import { tDynamic } from '../../src/i18n';

export default function IdCountryScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [country, setCountry] = useState('AR');

  return (
    <View
      className="flex-1 bg-cream-50 dark:bg-dark-bg px-6"
      style={{ paddingTop: insets.top + 10, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <OnboardingHeader
          stepText={tDynamic('auth.stepOf', { step: 2, total: 6 })}
          onBackPress={() => router.back()}
        />
        <OnboardingProgressBar step={2} total={6} />

        <View style={{ gap: 8, marginTop: 16 }}>
          <Text
            className="text-3xl font-black text-primary-600 dark:text-dark-primary"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 36,
            }}
          >
            {tDynamic('onboarding.documentCountryQuestion')}
          </Text>
          <Text
            className="text-body text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 23 }}
          >
            {tDynamic('onboarding.documentCountrySubtitle')}
          </Text>
        </View>

        <Pressable
          onPress={() => setCountry(country === 'AR' ? 'OT' : 'AR')}
          className="h-16 flex-row items-center justify-between rounded-xl border-2 border-primary-600 dark:border-dark-primary dark:border-dark-primary bg-white dark:bg-dark-surface px-3"
        >
          <View className="flex-row items-center" style={{ gap: 14 }}>
            <View className="flex h-[22px] w-7 items-center justify-center rounded-md bg-accent-100 dark:bg-dark-muted">
              <Text
                className="text-xs font-extrabold text-accent-700 dark:text-dark-primary"
                style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
              >
                {country}
              </Text>
            </View>
            <Text
              className="text-base font-bold text-primary-600 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              {country === 'AR'
                ? tDynamic('onboarding.argentina')
                : tDynamic('onboarding.otherCountry')}
            </Text>
          </View>
          <Text
            className="text-[22px] text-gray-500 dark:text-dark-tertiary"
            style={{ fontFamily: 'PlusJakartaSans-Regular' }}
          >
            ⌄
          </Text>
        </Pressable>
      </View>

      <View className="flex-1" />

      <Pressable
        onPress={() => router.push('/onboarding/id-document-type')}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600"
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
