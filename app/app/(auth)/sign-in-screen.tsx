import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  AuthAppleIcon,
  AuthButton,
  AuthDivider,
  AuthErrorMessage,
  AuthGoogleIcon,
  AuthMiniMark,
  AuthScreen,
  AuthTitleBlock,
  PaperAuthHeader,
  authColors,
} from '../../src/components/auth/PaperAuthFlow';
import { captureAnalyticsEvent } from '../../src/lib/analytics';
import { startSocialSignIn } from '../../src/lib/auth';
import { tDynamic } from '../../src/i18n';
import {
  getAuthEntryIntent,
  getAuthRedirectHref,
  getAuthRedirectParam,
} from '../../src/lib/authRedirect';

export default function SignInScreen(): JSX.Element {
  const router = useRouter();
  // Using tDynamic for this file to avoid deep type instantiation during extraction phase
  const params = useLocalSearchParams<{ intent?: string; next?: string }>();
  const intent = getAuthEntryIntent(params.intent);
  const next = getAuthRedirectParam(params.next);
  const redirectHref = getAuthRedirectHref(params.next);
  const authParams = intent ? { intent, next } : next ? { next } : undefined;
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittingProvider, setSubmittingProvider] = useState<'apple' | 'google' | null>(null);

  const handleSocialStart = async (provider: 'apple' | 'google'): Promise<void> => {
    setErrorMessage(null);
    setSubmittingProvider(provider);
    try {
      await startSocialSignIn(provider);
      captureAnalyticsEvent('social auth started', { source: 'entry_account_sign_in', provider });
      router.replace(redirectHref);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : tDynamic('auth.providerStartError'));
    } finally {
      setSubmittingProvider(null);
    }
  };

  return (
    <AuthScreen
      footer={
        <Text
          style={styles.footerLink}
          onPress={() => {
            router.replace({ pathname: '/(auth)/sign-up', params: authParams });
          }}
        >
          {tDynamic('auth.dontHaveAccount')} {tDynamic('auth.createOne')}
        </Text>
      }
    >
      <PaperAuthHeader onBackPress={() => router.back()} />

      <AuthTitleBlock
        title={
          intent === 'verification' ? tDynamic('auth.signInToVerify') : tDynamic('auth.signIn')
        }
        subtitle={
          intent === 'verification'
            ? tDynamic('auth.signInToVerifySubtitle')
            : tDynamic('auth.signInSubtitle')
        }
      />

      <View style={styles.buttonStack}>
        <AuthButton
          testID="sign-in-apple-button"
          onPress={() => {
            void handleSocialStart('apple');
          }}
          disabled={submittingProvider !== null}
          leading={<AuthAppleIcon inverted />}
        >
          {submittingProvider === 'apple'
            ? tDynamic('auth.openingProvider', { provider: 'Apple' })
            : tDynamic('auth.continueWithProvider', { provider: 'Apple' })}
        </AuthButton>

        <AuthButton
          testID="sign-in-google-button"
          variant="secondary"
          onPress={() => {
            void handleSocialStart('google');
          }}
          disabled={submittingProvider !== null}
          leading={<AuthGoogleIcon />}
        >
          {submittingProvider === 'google'
            ? tDynamic('auth.openingProvider', { provider: 'Google' })
            : tDynamic('auth.continueWithProvider', { provider: 'Google' })}
        </AuthButton>
      </View>

      <AuthDivider />

      <AuthButton
        testID="sign-in-email-button"
        variant="secondary"
        leading={<AuthMiniMark label="@" />}
        onPress={() => {
          router.push({ pathname: '/(auth)/sign-in-email', params: authParams });
        }}
      >
        {tDynamic('auth.continueWithEmail')}
      </AuthButton>

      {errorMessage ? <AuthErrorMessage>{errorMessage}</AuthErrorMessage> : null}
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  buttonStack: {
    gap: 12,
  },
  footerLink: {
    color: authColors.secondary,
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '800',
  },
});
