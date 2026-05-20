import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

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
import {
  sendEmailVerificationOtp,
  sendSignupEmailOtp,
  verifyEmailVerificationOtp,
  verifySignupEmailOtp,
} from '../../src/lib/auth';
import { getAuthEntryIntent, getAuthRedirectHref } from '../../src/lib/authRedirect';

const RESEND_SECONDS = 60;

function maskEmail(email: string | undefined): string {
  if (!email) {
    return 'tu email';
  }

  const [localPart, domain] = email.split('@');

  if (!localPart || !domain) {
    return email;
  }

  const visibleStart = localPart.slice(0, 2);
  const visibleEnd = localPart.length > 4 ? localPart.slice(-1) : '';

  return `${visibleStart}${'*'.repeat(Math.max(2, localPart.length - 3))}${visibleEnd}@${domain}`;
}

export default function SignUpEmailCodeScreen(): JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{
    email?: string;
    emailVerificationToken?: string;
    fullName?: string;
    intent?: string;
    next?: string;
    phase?: string;
  }>();
  const intent = getAuthEntryIntent(params.intent);
  const redirectHref = getAuthRedirectHref(params.next);
  const isPreSignup = params.phase === 'pre';
  const [code, setCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (resendTimer <= 0) {
      return;
    }

    const timeout = setTimeout(() => setResendTimer((value) => Math.max(0, value - 1)), 1000);
    return () => clearTimeout(timeout);
  }, [resendTimer]);

  const handleVerify = async (): Promise<void> => {
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      if (isPreSignup) {
        const token = await verifySignupEmailOtp(params.email ?? '', code.trim());
        router.push({
          pathname: '/(auth)/sign-up-phone',
          params: {
            fullName: params.fullName,
            email: params.email,
            emailVerificationToken: token,
            intent,
            next: params.next,
          },
        });
        return;
      }

      await verifyEmailVerificationOtp(code.trim());
      router.replace(redirectHref);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Código inválido o vencido');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async (): Promise<void> => {
    setErrorMessage(null);
    setIsResending(true);

    try {
      if (isPreSignup) {
        await sendSignupEmailOtp(params.email ?? '');
      } else {
        await sendEmailVerificationOtp();
      }
      setResendTimer(RESEND_SECONDS);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No pudimos reenviar el código');
    } finally {
      setIsResending(false);
    }
  };

  return (
    <AuthScreen
      footer={
        <View style={styles.footerStack}>
          <AuthButton
            disabled={code.trim().length < 4 || isSubmitting}
            onPress={() => {
              void handleVerify();
            }}
          >
            {isSubmitting ? 'Validando...' : 'Verificar email'}
          </AuthButton>

          <Pressable
            disabled={resendTimer > 0 || isSubmitting || isResending}
            onPress={() => {
              void handleResend();
            }}
            accessibilityRole="button"
          >
            <Text style={[styles.resendText, resendTimer > 0 ? styles.resendDisabled : null]}>
              {isResending
                ? 'Reenviando...'
                : resendTimer > 0
                  ? `Reenviar código en ${resendTimer}s`
                  : 'Reenviar código'}
            </Text>
          </Pressable>
        </View>
      }
    >
      <PaperAuthHeader
        stepText={isPreSignup ? 'Paso 3 de 6' : 'Paso 6 de 6'}
        onBackPress={() => router.back()}
      />
      <AuthProgressBar step={isPreSignup ? 3 : 6} total={6} />

      <View style={{ gap: 24 }}>
        <AuthTitleBlock
          compact
          title="Verificá tu email"
          subtitle={
            intent === 'verification'
              ? `Ingresá el código que mandamos a ${maskEmail(params.email)} para seguir con KYC.`
              : `Ingresá el código que mandamos a ${maskEmail(params.email)}.`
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
