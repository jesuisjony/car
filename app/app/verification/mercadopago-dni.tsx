import * as WebBrowser from 'expo-web-browser';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OnboardingHeader, OnboardingProgressBar } from '../../src/components/onboarding';
import { captureAnalyticsEvent } from '../../src/lib/analytics';
import { ApiRequestError } from '../../src/lib/api';
import { useAuthSession } from '../../src/lib/auth';
import {
  firstParam,
  getMercadoPagoIdentityValidationStatus,
  getKycEntryPoint,
  getSafeNext,
  isValidDni,
  normalizeDni,
  startMercadoPagoIdentityValidation,
} from '../../src/lib/verification';
import { useTranslation } from '../../src/i18n';
import { useAppThemeColors } from '../../src/lib/themeColors';

const MERCADO_PAGO_STATUS_TIMEOUT_MS = 120000;
const MERCADO_PAGO_STATUS_INTERVAL_MS = 1500;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export default function MercadoPagoDniScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const colors = useAppThemeColors();
  const { user } = useAuthSession();
  const params = useLocalSearchParams<{ entryPoint?: string; next?: string }>();
  const [dni, setDni] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const entryPoint = getKycEntryPoint(params.entryPoint);

  const waitForValidationStatus = async (attemptId: string) => {
    const startedAt = Date.now();

    while (Date.now() - startedAt < MERCADO_PAGO_STATUS_TIMEOUT_MS) {
      const status = await getMercadoPagoIdentityValidationStatus({ attemptId });

      if (status.status !== 'pending') {
        return status;
      }

      await sleep(MERCADO_PAGO_STATUS_INTERVAL_MS);
    }

    return await getMercadoPagoIdentityValidationStatus({ attemptId });
  };

  const handleSubmit = async (): Promise<void> => {
    if (!user?.id || isSubmitting) {
      return;
    }

    if (!isValidDni(dni)) {
      setErrorMessage(t('verification.dniInvalid'));
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    captureAnalyticsEvent('kyc dni submitted', {
      entryPoint,
      dniLength: normalizeDni(dni).length,
    });

    try {
      const started = await startMercadoPagoIdentityValidation({
        userId: user.id,
        dni: normalizeDni(dni),
      });

      await WebBrowser.openBrowserAsync(started.authorizationUrl, {
        controlsColor: colors.action,
        dismissButtonStyle: 'close',
        presentationStyle: WebBrowser.WebBrowserPresentationStyle.FULL_SCREEN,
        toolbarColor: colors.surface,
      });

      setIsCheckingStatus(true);
      const status = await waitForValidationStatus(started.attemptId);

      if (status.status === 'approved' && status.result === 'matched') {
        router.replace(getSafeNext(params.next) ?? '/(root)/(tabs)');
        return;
      }

      if (status.status === 'pending') {
        captureAnalyticsEvent('kyc mercadopago still pending', {
          entryPoint,
        });
        router.replace({
          pathname: '/verification/mercadopago-failed',
          params: {
            attemptId: started.attemptId,
            entryPoint,
            next: firstParam(params.next),
            reason: 'pending',
          },
        });
        return;
      }

      router.replace({
        pathname: '/verification/mercadopago-failed',
        params: {
          attemptId: started.attemptId,
          entryPoint,
          next: firstParam(params.next),
          reason: status.result ?? 'provider_error',
        },
      });
    } catch (error) {
      if (
        error instanceof ApiRequestError &&
        (error.statusCode === 401 || error.statusCode === 429)
      ) {
        setErrorMessage(
          error.statusCode === 429 ? t('verification.mercadoPagoRateLimited') : error.message,
        );
        return;
      }

      Alert.alert(
        t('verification.mercadoPagoFailedTitle'),
        error instanceof Error ? error.message : t('common.errorGeneric'),
      );
      router.replace({
        pathname: '/verification/mercadopago-failed',
        params: { entryPoint, next: firstParam(params.next), reason: 'provider_error' },
      });
    } finally {
      setIsCheckingStatus(false);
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
        <OnboardingProgressBar step={1.5} total={3} fillColor={colors.action} />
        <View style={{ gap: 10, marginTop: 12 }}>
          <Text
            className="text-3xl font-black text-primary-600 dark:text-dark-primary"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 36,
            }}
          >
            {t('verification.dniTitle')}
          </Text>
          <Text
            className="text-body text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 23 }}
          >
            {t('verification.dniSubtitle')}
          </Text>
        </View>

        <View style={{ gap: 8 }}>
          <Text
            className="text-sm font-bold text-primary-600 dark:text-dark-primary"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            {t('verification.dniLabel')}
          </Text>
          <TextInput
            value={dni}
            onChangeText={(value) => setDni(normalizeDni(value).slice(0, 8))}
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={8}
            placeholder="12345678"
            className="h-14 rounded-xl border border-gray-200 bg-white px-4 text-lg text-primary-600 dark:border-dark-border dark:bg-dark-surface dark:text-dark-primary"
            style={{ fontFamily: 'PlusJakartaSans-Regular' }}
          />
          {errorMessage ? (
            <Text
              className="text-small font-bold text-red-600"
              style={{ fontFamily: 'PlusJakartaSans-Bold', lineHeight: 20 }}
            >
              {errorMessage}
            </Text>
          ) : null}
        </View>
      </View>

      <View className="flex-1" />

      <Pressable
        disabled={isSubmitting}
        onPress={() => {
          void handleSubmit();
        }}
        className={`h-[54px] items-center justify-center rounded-2xl ${
          isSubmitting ? 'bg-gray-300' : 'bg-primary-600'
        }`}
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          {isCheckingStatus
            ? t('verification.checkingMercadoPago')
            : isSubmitting
              ? t('verification.openingMercadoPago')
              : t('verification.continueWithMercadoPago')}
        </Text>
      </Pressable>
    </View>
  );
}
