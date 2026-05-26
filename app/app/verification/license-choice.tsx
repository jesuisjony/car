import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { startDiditVerification } from '../../src/lib/diditSdk';
import { useAuthSession } from '../../src/lib/auth';
import { OnboardingHeader } from '../../src/components/onboarding';
import { startDiditVerificationSession } from '../../src/lib/verification';
import { useFlowProgressStore } from '../../src/store/flowProgress';

type OptionId = 'license' | 'other';

const CONSENT_VERSION = 'identity-license-choice-2026-05';

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function getSafeNext(value: string | string[] | undefined): string | null {
  const next = firstParam(value);

  if (!next || !next.startsWith('/') || next.startsWith('//')) {
    return null;
  }

  return next;
}

export default function VerificationLicenseChoiceScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isAuthenticated, isPending, user } = useAuthSession();
  const params = useLocalSearchParams<{ next?: string }>();
  const [selected, setSelected] = useState<OptionId>('license');
  const [isStarting, setIsStarting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const setDiditIncomplete = useFlowProgressStore((state) => state.setDiditIncomplete);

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

  const handleContinue = async (): Promise<void> => {
    if (isStarting) {
      return;
    }

    setIsStarting(true);
    setErrorMessage(null);

    try {
      const session = await startDiditVerificationSession({
        userId: user.id,
        consentVersion: CONSENT_VERSION,
        hasArgentineDriversLicense: selected === 'license',
        language: 'es',
      });

      const result = await startDiditVerification({
        sessionToken: session.sessionToken,
        verificationUrl: session.verificationUrl,
        languageCode: 'es',
      });

      if (result.type === 'failed') {
        setDiditIncomplete(user.id, true);
        setErrorMessage(result.message);
        return;
      }

      setDiditIncomplete(user.id, result.type !== 'completed');

      if (result.type !== 'cancelled') {
        const next = getSafeNext(params.next);

        if (next) {
          router.replace(next);
        } else {
          router.back();
        }
      }
    } catch (error) {
      setDiditIncomplete(user.id, true);
      setErrorMessage(error instanceof Error ? error.message : 'No pudimos iniciar Didit.');
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <View
      className="flex-1 bg-cream-50 dark:bg-dark-bg px-6"
      style={{ paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <OnboardingHeader onBackPress={() => router.back()} />

        <View style={{ gap: 10, marginTop: 12 }}>
          <Text
            className="text-3xl font-black text-primary-600 dark:text-dark-primary"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 36,
            }}
          >
            ¿Tenés licencia de conducir argentina a mano?
          </Text>
          <Text
            className="text-body text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 23 }}
          >
            Elegí qué documento vas a usar. Abrimos el flujo de Didit correcto según tu respuesta.
          </Text>
        </View>

        <View style={{ gap: 12 }}>
          <Pressable
            onPress={() => setSelected('license')}
            className={`h-[76px] flex-row items-center justify-between rounded-xl px-3 ${
              selected === 'license'
                ? 'border-2 border-primary bg-white dark:bg-dark-surface'
                : 'border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface'
            }`}
          >
            <View style={{ gap: 4 }}>
              <Text
                className="text-base font-black text-primary-600 dark:text-dark-primary"
                style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
              >
                Sí, tengo licencia argentina
              </Text>
              <Text
                className="text-small text-gray-600 dark:text-dark-secondary"
                style={{ fontFamily: 'PlusJakartaSans-Regular' }}
              >
                Verificación con licencia de conducir
              </Text>
            </View>
            <View
              className={`size-[22px] rounded-full ${selected === 'license' ? 'bg-primary' : 'border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-surface'}`}
              style={{ width: 22, height: 22 }}
            />
          </Pressable>

          <Pressable
            onPress={() => setSelected('other')}
            className={`h-[76px] flex-row items-center justify-between rounded-xl px-3 ${
              selected === 'other'
                ? 'border-2 border-primary bg-white dark:bg-dark-surface'
                : 'border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface'
            }`}
          >
            <View style={{ gap: 4 }}>
              <Text
                className="text-base font-black text-primary-600 dark:text-dark-primary"
                style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
              >
                No, usar otro documento
              </Text>
              <Text
                className="text-small text-gray-600 dark:text-dark-secondary"
                style={{ fontFamily: 'PlusJakartaSans-Regular' }}
              >
                Verificación con DNI argentino o pasaporte
              </Text>
            </View>
            <View
              className={`size-[22px] rounded-full ${selected === 'other' ? 'bg-primary' : 'border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-surface'}`}
              style={{ width: 22, height: 22 }}
            />
          </Pressable>
        </View>

        {errorMessage ? (
          <Text
            className="text-small font-bold text-red-600"
            style={{ fontFamily: 'PlusJakartaSans-Bold', lineHeight: 20 }}
          >
            {errorMessage}
          </Text>
        ) : null}
      </View>

      <View className="flex-1" />

      <Pressable
        disabled={isStarting}
        onPress={() => {
          void handleContinue();
        }}
        className={`h-[54px] items-center justify-center rounded-2xl ${
          isStarting ? 'bg-gray-300' : 'bg-primary-600'
        }`}
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          {isStarting ? 'Abriendo Didit...' : 'Continuar'}
        </Text>
      </Pressable>
    </View>
  );
}
