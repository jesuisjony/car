import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OnboardingHeader, OnboardingProgressBar } from '../../src/components/onboarding';
import { captureAnalyticsEvent } from '../../src/lib/analytics';
import { useAuthSession } from '../../src/lib/auth';
import { startDiditVerification } from '../../src/lib/diditSdk';
import {
  createDiditKycSession,
  firstParam,
  getMercadoPagoIdentityValidationStatus,
  getSafeNext,
  isDiditCapacityExceededError,
} from '../../src/lib/verification';
import { useTranslation } from '../../src/i18n';
import { useAppThemeColors } from '../../src/lib/themeColors';
import { useFlowProgressStore } from '../../src/store/flowProgress';

const CONSENT_VERSION = 'identity-mercadopago-fallback-2026-05';

export default function MercadoPagoFailedScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const colors = useAppThemeColors();
  const { user } = useAuthSession();
  const params = useLocalSearchParams<{
    attemptId?: string;
    entryPoint?: string;
    next?: string;
    reason?: string;
  }>();
  const [isStarting, setIsStarting] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const setDiditIncomplete = useFlowProgressStore((state) => state.setDiditIncomplete);
  const attemptId = firstParam(params.attemptId);
  const reason = firstParam(params.reason);

  const handleCheckAgainPress = async (): Promise<void> => {
    if (!attemptId || isChecking) {
      return;
    }

    setIsChecking(true);

    try {
      const status = await getMercadoPagoIdentityValidationStatus({ attemptId });

      if (status.status === 'approved' && status.result === 'matched') {
        router.replace(getSafeNext(params.next) ?? '/(root)/(tabs)');
        return;
      }

      if (status.status === 'pending') {
        Alert.alert(
          t('verification.checkingMercadoPago'),
          t('verification.mercadoPagoStillChecking'),
        );
        return;
      }
    } catch (error) {
      Alert.alert(
        t('verification.mercadoPagoFailedTitle'),
        error instanceof Error ? error.message : t('common.errorGeneric'),
      );
    } finally {
      setIsChecking(false);
    }
  };

  const handleDiditPress = async (): Promise<void> => {
    if (!user?.id || isStarting) {
      return;
    }

    setIsStarting(true);
    captureAnalyticsEvent('kyc fallback shown', {
      fromProvider: 'mercado_pago',
      toProvider: 'didit',
      reason: reason ?? 'provider_error',
    });

    try {
      const session = await createDiditKycSession({
        userId: user.id,
        consentVersion: CONSENT_VERSION,
        language: 'es',
      });

      const result = await startDiditVerification({
        sessionToken: session.sessionToken,
        verificationUrl: session.verificationUrl,
        languageCode: 'es',
      });

      if (result.type === 'failed') {
        setDiditIncomplete(user.id, true);
        Alert.alert(t('verification.diditOpenFailedTitle'), result.message);
        return;
      }

      setDiditIncomplete(user.id, result.type !== 'completed');

      if (result.type !== 'cancelled') {
        router.replace(getSafeNext(params.next) ?? '/(root)/(tabs)');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : t('common.errorGeneric');

      if (isDiditCapacityExceededError(error)) {
        router.replace({
          pathname: '/verification/kyc-waitlist',
          params: { entryPoint: firstParam(params.entryPoint) ?? 'didit_capacity' },
        });
        return;
      }

      Alert.alert(t('verification.diditOpenFailedTitle'), message);
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <View
      className="flex-1 bg-cream-50 px-6 dark:bg-dark-bg"
      style={{ paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <OnboardingHeader stepText={t('verification.title')} onBackPress={() => router.back()} />
        <OnboardingProgressBar step={2} total={3} fillColor={colors.action} />
        <View style={{ gap: 10, marginTop: 24 }}>
          <Text
            className="text-3xl font-black text-primary-600 dark:text-dark-primary"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 36,
            }}
          >
            {t('verification.mercadoPagoFailedTitle')}
          </Text>
          <Text
            className="text-body text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 23 }}
          >
            {reason === 'pending'
              ? t('verification.mercadoPagoStillChecking')
              : t('verification.mercadoPagoFailedSubtitle')}
          </Text>
        </View>
      </View>

      <View className="flex-1" />

      <View style={{ gap: 12 }}>
        {attemptId ? (
          <Pressable
            disabled={isChecking}
            onPress={() => {
              void handleCheckAgainPress();
            }}
            className={`h-[54px] items-center justify-center rounded-2xl ${
              isChecking ? 'bg-gray-300' : 'bg-primary-600'
            }`}
          >
            <Text
              className="text-base font-extrabold text-white"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              {isChecking
                ? t('verification.checkingMercadoPago')
                : t('verification.mercadoPagoRetryCheck')}
            </Text>
          </Pressable>
        ) : null}
        <Pressable
          disabled={isStarting}
          onPress={() => {
            void handleDiditPress();
          }}
          className={`h-[54px] items-center justify-center rounded-2xl ${
            isStarting ? 'bg-gray-300' : attemptId ? 'bg-gray-900' : 'bg-primary-600'
          }`}
        >
          <Text
            className="text-base font-extrabold text-white"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            {isStarting ? t('common.loading') : t('verification.verifyDocuments')}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => router.back()}
          className="h-[54px] items-center justify-center rounded-2xl border border-gray-200 bg-white dark:border-dark-border dark:bg-dark-surface"
        >
          <Text
            className="text-base font-extrabold text-primary-600 dark:text-dark-primary"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            {t('common.back')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
