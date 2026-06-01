import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OnboardingHeader, OnboardingProgressBar } from '../../src/components/onboarding';
import { captureAnalyticsEvent } from '../../src/lib/analytics';
import { useAuthSession } from '../../src/lib/auth';
import { getKycEntryPoint, joinKycWaitlist } from '../../src/lib/verification';
import { useTranslation } from '../../src/i18n';
import { useAppThemeColors } from '../../src/lib/themeColors';

export default function KycWaitlistScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const colors = useAppThemeColors();
  const { user } = useAuthSession();
  const params = useLocalSearchParams<{ entryPoint?: string }>();
  const [joined, setJoined] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const entryPoint = getKycEntryPoint(params.entryPoint);

  const handleJoinPress = async (): Promise<void> => {
    if (!user?.id || isSubmitting) {
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await joinKycWaitlist({
        userId: user.id,
        source: entryPoint,
      });
      captureAnalyticsEvent('kyc didit waitlist joined', {
        entryPoint,
        status: result.status,
      });
      setJoined(true);
    } catch (error) {
      Alert.alert(
        t('verification.waitlistErrorTitle'),
        error instanceof Error ? error.message : t('common.errorGeneric'),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View
      className="flex-1 bg-cream-50 px-6 dark:bg-dark-bg"
      style={{ paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <OnboardingHeader stepText={t('verification.title')} onBackPress={() => router.back()} />
        <OnboardingProgressBar step={joined ? 3 : 2} total={3} fillColor={colors.action} />
        <View style={{ gap: 10, marginTop: 24 }}>
          <Text
            className="text-3xl font-black text-primary-600 dark:text-dark-primary"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 36,
            }}
          >
            {joined ? t('verification.waitlistJoinedTitle') : t('verification.waitlistTitle')}
          </Text>
          <Text
            className="text-body text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 23 }}
          >
            {joined ? t('verification.waitlistJoinedSubtitle') : t('verification.waitlistSubtitle')}
          </Text>
        </View>
      </View>

      <View className="flex-1" />

      <View style={{ gap: 12 }}>
        <Pressable
          disabled={isSubmitting}
          onPress={() => {
            if (joined) {
              router.replace('/(root)/(tabs)');
              return;
            }

            void handleJoinPress();
          }}
          className={`h-[54px] items-center justify-center rounded-2xl ${
            isSubmitting ? 'bg-gray-300' : 'bg-primary-600'
          }`}
        >
          <Text
            className="text-base font-extrabold text-white"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            {joined
              ? t('verification.done')
              : isSubmitting
                ? t('common.loading')
                : t('verification.joinWaitlist')}
          </Text>
        </Pressable>

        {joined ? null : (
          <Pressable
            onPress={() => router.back()}
            className="h-[54px] items-center justify-center rounded-2xl border border-gray-200 bg-white dark:border-dark-border dark:bg-dark-surface"
          >
            <Text
              className="text-base font-extrabold text-primary-600 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              {t('common.cancel')}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
