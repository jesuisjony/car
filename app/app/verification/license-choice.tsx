import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Image, Pressable, Text, View } from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import mercadoPagoLogo from '../../assets/brands/mercado-pago-vertical.png';
import { OnboardingHeader, OnboardingProgressBar } from '../../src/components/onboarding';
import { captureAnalyticsEvent } from '../../src/lib/analytics';
import { useAuthSession } from '../../src/lib/auth';
import { startDiditVerification } from '../../src/lib/diditSdk';
import {
  createDiditKycSession,
  firstParam,
  getKycEntryPoint,
  getSafeNext,
  getVerificationPurpose,
  isDiditCapacityExceededError,
  startDiditVerificationSession,
} from '../../src/lib/verification';
import { useTranslation } from '../../src/i18n';
import { useAppThemeColors } from '../../src/lib/themeColors';
import { useFlowProgressStore } from '../../src/store/flowProgress';

type VerificationMethod = 'mercado_pago' | 'didit';

const CONSENT_VERSION = 'identity-choice-2026-05';
const DRIVER_LICENSE_CONSENT_VERSION = 'driver-license-choice-2026-05';

export default function VerificationMethodChoiceScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const colors = useAppThemeColors();
  const { isAuthenticated, isPending, user } = useAuthSession();
  const params = useLocalSearchParams<{ next?: string; entryPoint?: string; purpose?: string }>();
  const [isStarting, setIsStarting] = useState(false);
  const setDiditIncomplete = useFlowProgressStore((state) => state.setDiditIncomplete);
  const entryPoint = getKycEntryPoint(params.entryPoint);
  const purpose = getVerificationPurpose(params.purpose);
  const isDriverLicensePurpose = purpose === 'driver_license';

  useEffect(() => {
    captureAnalyticsEvent('kyc entry opened', {
      entryPoint,
      purpose,
    });
  }, [entryPoint, purpose]);

  if (isPending) {
    return <View className="flex-1 bg-cream-50 dark:bg-dark-bg" />;
  }

  if (!isAuthenticated || !user?.id) {
    return (
      <Redirect
        href={{
          pathname: '/(auth)',
          params: { intent: 'verification', next: '/verification/license-choice' },
        }}
      />
    );
  }

  const handleMethodPress = async (method: VerificationMethod): Promise<void> => {
    captureAnalyticsEvent('kyc verification method selected', {
      method,
      entryPoint,
      purpose,
    });

    if (method === 'mercado_pago' && !isDriverLicensePurpose) {
      router.push({
        pathname: '/verification/mercadopago-dni',
        params: {
          entryPoint,
          next: firstParam(params.next),
        },
      });
      return;
    }

    if (isStarting) {
      return;
    }

    setIsStarting(true);

    try {
      const session = isDriverLicensePurpose
        ? await startDiditVerificationSession({
            userId: user.id,
            consentVersion: DRIVER_LICENSE_CONSENT_VERSION,
            hasArgentineDriversLicense: true,
            language: 'es',
          })
        : await createDiditKycSession({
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
        const next = getSafeNext(params.next);
        router.replace(next ?? '/(root)/(tabs)');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : t('common.errorGeneric');

      if (isDiditCapacityExceededError(error)) {
        router.replace({
          pathname: '/verification/kyc-waitlist',
          params: { entryPoint },
        });
        return;
      }

      Alert.alert(t('verification.diditOpenFailedTitle'), message);
    } finally {
      setIsStarting(false);
    }
  };

  if (isDriverLicensePurpose) {
    return (
      <View
        className="flex-1 bg-cream-50 px-6 dark:bg-dark-bg"
        style={{ paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
      >
        <View style={{ gap: 24 }}>
          <OnboardingHeader stepText={t('verification.title')} onBackPress={() => router.back()} />

          <View style={{ gap: 10, marginTop: 12 }}>
            <Text
              className="text-3xl font-black text-primary-600 dark:text-dark-primary"
              style={{
                fontFamily: 'PlusJakartaSans-Black',
                fontVariationSettings: "'wght' 900",
                lineHeight: 36,
              }}
            >
              {t('verification.driverLicenseChoiceTitle')}
            </Text>
            <Text
              className="text-body text-gray-600 dark:text-dark-secondary"
              style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 23 }}
            >
              {t('verification.driverLicenseChoiceSubtitle')}
            </Text>
          </View>
        </View>

        <View className="flex-1" />

        <Pressable
          disabled={isStarting}
          onPress={() => {
            void handleMethodPress('didit');
          }}
          className={`h-[54px] items-center justify-center rounded-2xl ${
            isStarting ? 'bg-gray-300' : 'bg-primary-600'
          }`}
        >
          <Text
            className="text-base font-extrabold text-white"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            {isStarting ? t('common.loading') : t('common.continue')}
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View
      className="flex-1 bg-cream-50 px-6 dark:bg-dark-bg"
      style={{ paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <OnboardingHeader stepText={t('verification.title')} onBackPress={() => router.back()} />
        <OnboardingProgressBar step={1} total={3} fillColor={colors.action} />

        <View style={{ gap: 10, marginTop: 12 }}>
          <Text
            className="text-3xl font-black text-primary-600 dark:text-dark-primary"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 36,
            }}
          >
            {isDriverLicensePurpose
              ? t('verification.driverLicenseChoiceTitle')
              : t('verification.choiceTitle')}
          </Text>
          <Text
            className="text-body text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 23 }}
          >
            {isDriverLicensePurpose
              ? t('verification.driverLicenseChoiceSubtitle')
              : t('verification.choiceSubtitle')}
          </Text>
        </View>

        <View style={{ gap: 12 }}>
          <VerificationOption
            title={
              isDriverLicensePurpose
                ? t('verification.driverLicenseDiditOptionTitle')
                : t('verification.diditOptionTitle')
            }
            subtitle={
              isDriverLicensePurpose
                ? t('verification.driverLicenseDiditOptionSubtitle')
                : t('verification.diditOptionSubtitle')
            }
            disabled={isStarting}
            onPress={() => {
              void handleMethodPress('didit');
            }}
          />
          {isDriverLicensePurpose ? null : (
            <VerificationOption
              title={t('verification.mercadoPagoOptionTitle')}
              subtitle={t('verification.mercadoPagoOptionSubtitle')}
              brandAsset={mercadoPagoLogo}
              brandAssetLabel="Mercado Pago"
              onPress={() => {
                void handleMethodPress('mercado_pago');
              }}
            />
          )}
        </View>

        {isDriverLicensePurpose ? null : (
          <Text
            className="text-small text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 20 }}
          >
            {t('verification.optionalDriverChecksNote')}
          </Text>
        )}
      </View>
    </View>
  );
}

function VerificationOption({
  title,
  subtitle,
  brandAsset,
  brandAssetLabel,
  disabled,
  onPress,
}: {
  title: string;
  subtitle: string;
  brandAsset?: ImageSourcePropType;
  brandAssetLabel?: string;
  disabled?: boolean;
  onPress: () => void;
}): JSX.Element {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      className="min-h-[78px] flex-row items-center justify-between rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-dark-border dark:bg-dark-surface"
    >
      {brandAsset ? (
        <Image
          source={brandAsset}
          accessibilityIgnoresInvertColors
          accessibilityLabel={brandAssetLabel}
          resizeMode="contain"
          style={{ width: 44, height: 44, marginRight: 12 }}
        />
      ) : null}
      <View style={{ flex: 1, gap: 4 }}>
        <Text
          className="text-base font-black text-primary-600 dark:text-dark-primary"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          {title}
        </Text>
        <Text
          className="text-small text-gray-600 dark:text-dark-secondary"
          style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 19 }}
        >
          {subtitle}
        </Text>
      </View>
      <Text
        className="text-2xl text-gray-500 dark:text-dark-secondary"
        style={{ fontFamily: 'PlusJakartaSans-Regular' }}
      >
        ›
      </Text>
    </Pressable>
  );
}
