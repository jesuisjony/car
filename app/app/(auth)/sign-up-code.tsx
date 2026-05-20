import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';

import {
  DEFAULT_PHONE_COUNTRY,
  normalizePhoneNumberForCountry,
  type SupportedPhoneCountry,
} from '@car/shared';

import {
  AuthButton,
  AuthCodeInput,
  AuthErrorMessage,
  AuthProgressBar,
  AuthScreen,
  AuthTitleBlock,
  PaperAuthHeader,
  authColors,
} from '../../src/components/auth/PaperAuthFlow';
import { useAuthSession, verifyPhoneOtp } from '../../src/lib/auth';
import {
  getAuthEntryIntent,
  getAuthRedirectHref,
  getAuthRedirectParam,
} from '../../src/lib/authRedirect';
import { triggerDiditIdentityVerification } from '../../src/lib/identityVerification';

const RESEND_SECONDS = 30;

export default function SignUpCodeScreen(): JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{
    fullName?: string;
    email?: string;
    emailVerificationToken?: string;
    intent?: string;
    mode?: string;
    next?: string;
    phoneCountry?: string;
    phoneNumber?: string;
  }>();
  const [code, setCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(RESEND_SECONDS);
  const { user: sessionUser } = useAuthSession();
  const queryClient = useQueryClient();

  const isProfilePhoneUpdate = params.mode === 'profile-phone';
  const mode = params.mode === 'social' ? 'social' : 'email';
  const intent = getAuthEntryIntent(params.intent);
  const next = getAuthRedirectParam(params.next);
  const redirectHref = getAuthRedirectHref(params.next);
  const currentStep = mode === 'social' ? 4 : 5;
  const totalSteps = mode === 'social' ? 5 : 6;
  const maskedPhone = params.phoneNumber
    ? `${params.phoneNumber.slice(0, 4)}${'*'.repeat(Math.max(0, params.phoneNumber.length - 6))}${params.phoneNumber.slice(-2)}`
    : '';

  useEffect(() => {
    if (resendTimer <= 0) return;
    const timeout = setTimeout(() => setResendTimer((value) => Math.max(0, value - 1)), 1000);
    return () => clearTimeout(timeout);
  }, [resendTimer]);

  const handleContinue = async (): Promise<void> => {
    setErrorMessage(null);
    setIsSubmitting(true);
    const country =
      (params.phoneCountry as SupportedPhoneCountry | undefined) ?? DEFAULT_PHONE_COUNTRY;
    const normalizedPhone = normalizePhoneNumberForCountry(params.phoneNumber ?? '', country);

    if (!normalizedPhone && !__DEV__) {
      setErrorMessage('Número inválido para validar el código');
      setIsSubmitting(false);
      return;
    }

    if (normalizedPhone) {
      try {
        await verifyPhoneOtp(normalizedPhone, code);
      } catch (error) {
        if (!__DEV__) {
          setErrorMessage(error instanceof Error ? error.message : 'Código inválido o vencido');
          setIsSubmitting(false);
          return;
        }
      }
    }

    if (mode === 'social') {
      if (sessionUser?.id) {
        try {
          await triggerDiditIdentityVerification(sessionUser.id);
        } catch {
          // The request and offer banners keep verification resumable.
        }
      }
      router.replace(redirectHref);
      return;
    }

    if (isProfilePhoneUpdate) {
      await queryClient.invalidateQueries({ queryKey: ['users', 'me'] });
      router.replace(redirectHref);
      return;
    }

    router.push({
      pathname: '/(auth)/sign-up-password',
      params: {
        fullName: params.fullName,
        email: params.email,
        emailVerificationToken: params.emailVerificationToken,
        intent,
        next,
        phoneCountry: params.phoneCountry,
        phoneNumber: params.phoneNumber,
      },
    });
  };

  return (
    <AuthScreen
      footer={
        <View style={styles.footerStack}>
          <AuthButton
            disabled={code.trim().length < 4 || isSubmitting}
            onPress={() => {
              void handleContinue();
            }}
          >
            {isSubmitting ? 'Validando...' : 'Verificar'}
          </AuthButton>

          <Pressable
            disabled={resendTimer > 0 || isSubmitting}
            onPress={() => {
              setResendTimer(RESEND_SECONDS);
            }}
            accessibilityRole="button"
          >
            <Text style={[styles.resendText, resendTimer > 0 ? styles.resendDisabled : null]}>
              {resendTimer > 0 ? `Reenviar código en ${resendTimer}s` : 'Reenviar código'}
            </Text>
          </Pressable>
        </View>
      }
    >
      <PaperAuthHeader
        stepText={isProfilePhoneUpdate ? 'Teléfono' : `Paso ${currentStep} de ${totalSteps}`}
        onBackPress={() => router.back()}
      />
      {isProfilePhoneUpdate ? null : <AuthProgressBar step={currentStep} total={totalSteps} />}

      <View style={{ gap: 24 }}>
        <AuthTitleBlock
          compact
          title="Ingresá el código"
          subtitle={
            isProfilePhoneUpdate
              ? `Enviamos un código a +54 9 ${maskedPhone || 'tu teléfono'}.`
              : intent === 'verification'
                ? `Confirmá el SMS a +54 9 ${maskedPhone || 'tu teléfono'} para seguir con KYC.`
                : `Enviamos un SMS a +54 9 ${maskedPhone || 'tu teléfono'}.`
          }
        />

        <AuthCodeInput value={code} onChangeText={setCode} />

        {errorMessage ? <AuthErrorMessage>{errorMessage}</AuthErrorMessage> : null}
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  footerStack: {
    gap: 12,
  },
  resendText: {
    color: authColors.primary,
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '900',
  },
  resendDisabled: {
    color: authColors.tertiary,
  },
});
