import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';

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
  confirmSignupEmailVerification,
  sendEmailVerificationOtp,
  sendSignupEmailOtp,
  verifyEmailVerificationOtp,
  verifySignupEmailOtp,
} from '../../src/lib/auth';
import { getAuthEntryIntent, getAuthRedirectHref } from '../../src/lib/authRedirect';
import type { CurrentUserProfileResponse } from '../../src/lib/user';
import { tDynamic } from '../../src/i18n';

const RESEND_SECONDS = 60;

function maskEmail(email: string | undefined): string {
  if (!email) {
    return tDynamic('auth.yourEmail');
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
    mode?: string;
    next?: string;
    phase?: string;
  }>();
  const queryClient = useQueryClient();
  const intent = getAuthEntryIntent(params.intent);
  const redirectHref = getAuthRedirectHref(params.next);
  const isPreSignup = params.phase === 'pre';
  const isProfileEmailUpdate = params.phase === 'profile-email' || params.mode === 'profile-email';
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
      if (isProfileEmailUpdate) {
        const token = await verifySignupEmailOtp(params.email ?? '', code.trim());
        const confirmed = await confirmSignupEmailVerification(params.email ?? '', token);
        queryClient.setQueryData<CurrentUserProfileResponse>(['users', 'me'], (current) =>
          current
            ? {
                ...current,
                user: {
                  ...current.user,
                  email: confirmed.email,
                  emailVerified: confirmed.emailVerified,
                },
              }
            : current,
        );
        const cachedProfile = queryClient.getQueryData<CurrentUserProfileResponse>(['users', 'me']);

        if (cachedProfile?.user.id) {
          queryClient.setQueryData(['users', cachedProfile.user.id], {
            user: {
              ...cachedProfile.user,
              email: confirmed.email,
              emailVerified: confirmed.emailVerified,
            },
          });
        }

        await queryClient.invalidateQueries({ queryKey: ['users', 'me'] });
        router.replace(redirectHref);
        return;
      }

      if (isPreSignup) {
        const token = await verifySignupEmailOtp(params.email ?? '', code.trim());
        router.push({
          pathname: '/(auth)/sign-up-phone',
          params: {
            fullName: params.fullName,
            email: params.email,
            emailVerificationToken: token,
            intent,
            mode: params.mode,
            next: params.next,
          },
        });
        return;
      }

      await verifyEmailVerificationOtp(code.trim());
      router.replace(redirectHref);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : tDynamic('auth.codeInvalidExpired'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async (): Promise<void> => {
    setErrorMessage(null);
    setIsResending(true);

    try {
      if (isPreSignup || isProfileEmailUpdate) {
        await sendSignupEmailOtp(params.email ?? '');
      } else {
        await sendEmailVerificationOtp();
      }
      setResendTimer(RESEND_SECONDS);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : tDynamic('auth.resendCodeError'));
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
            {isSubmitting ? tDynamic('auth.validating') : tDynamic('auth.verifyEmail')}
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
                ? tDynamic('auth.resending')
                : resendTimer > 0
                  ? tDynamic('auth.resendIn', { seconds: resendTimer })
                  : tDynamic('auth.resendCode')}
            </Text>
          </Pressable>
        </View>
      }
    >
      <PaperAuthHeader
        stepText={
          isProfileEmailUpdate
            ? tDynamic('auth.email')
            : tDynamic('auth.stepOf', { step: isPreSignup ? 3 : 6, total: 6 })
        }
        onBackPress={() => router.back()}
      />
      {isProfileEmailUpdate ? null : <AuthProgressBar step={isPreSignup ? 3 : 6} total={6} />}

      <View style={{ gap: 24 }}>
        <AuthTitleBlock
          compact
          title={
            isProfileEmailUpdate ? tDynamic('auth.confirmNewEmail') : tDynamic('auth.verifyEmail')
          }
          subtitle={
            isProfileEmailUpdate
              ? tDynamic('auth.emailCodeSent', { email: maskEmail(params.email) })
              : intent === 'verification'
                ? tDynamic('auth.emailCodeSentForVerification', { email: maskEmail(params.email) })
                : tDynamic('auth.emailCodeSent', { email: maskEmail(params.email) })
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
