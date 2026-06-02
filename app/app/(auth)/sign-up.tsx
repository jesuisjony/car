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
import { getAuthEntryIntent, getAuthRedirectParam } from '../../src/lib/authRedirect';
import { tDynamic } from '../../src/i18n';

export default function SignUpScreen(): JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{ intent?: string; next?: string }>();
  const intent = getAuthEntryIntent(params.intent);
  const next = getAuthRedirectParam(params.next);
  const authParams = intent ? { intent, next } : next ? { next } : undefined;
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [providerSubmitting, setProviderSubmitting] = useState<'apple' | 'google' | null>(null);

  const handleSocialStart = async (provider: 'apple' | 'google'): Promise<void> => {
    setErrorMessage(null);
    setProviderSubmitting(provider);
    try {
      const callbackParams = new URLSearchParams({ mode: 'social' });

      if (intent) {
        callbackParams.set('intent', intent);
      }

      if (next) {
        callbackParams.set('next', next);
      }

      await startSocialSignIn(provider, `/sign-up-phone?${callbackParams.toString()}`);
      captureAnalyticsEvent('social signup started', { source: 'entry_account_sign_up', provider });
      router.replace({
        pathname: '/(auth)/sign-up-phone',
        params: { intent, mode: 'social', next },
      });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : tDynamic('auth.providerStartError'));
    } finally {
      setProviderSubmitting(null);
    }
  };

  return (
    <AuthScreen
      footer={
        <View style={styles.footerStack}>
          <Text
            style={styles.footerLink}
            onPress={() => {
              router.replace({ pathname: '/(auth)/sign-in', params: authParams });
            }}
          >
            {tDynamic('auth.alreadyHaveAccount')} {tDynamic('auth.signIn')}
          </Text>
        </View>
      }
    >
      <PaperAuthHeader onBackPress={() => router.back()} />

      <AuthTitleBlock
        title={
          intent === 'verification'
            ? tDynamic('auth.createAccountToVerify')
            : tDynamic('auth.createAccount')
        }
        subtitle={
          intent === 'verification'
            ? tDynamic('auth.createAccountVerificationSubtitle')
            : tDynamic('auth.createAccountSubtitle')
        }
      />

      <View style={styles.buttonStack}>
        <AuthButton
          onPress={() => {
            void handleSocialStart('apple');
          }}
          disabled={providerSubmitting !== null}
          leading={<AuthAppleIcon inverted />}
        >
          {providerSubmitting === 'apple'
            ? tDynamic('auth.openingProvider', { provider: 'Apple' })
            : tDynamic('auth.createWithProvider', { provider: 'Apple' })}
        </AuthButton>

        <AuthButton
          variant="secondary"
          onPress={() => {
            void handleSocialStart('google');
          }}
          disabled={providerSubmitting !== null}
          leading={<AuthGoogleIcon />}
        >
          {providerSubmitting === 'google'
            ? tDynamic('auth.openingProvider', { provider: 'Google' })
            : tDynamic('auth.createWithProvider', { provider: 'Google' })}
        </AuthButton>
      </View>

      <AuthDivider />

      <AuthButton
        variant="secondary"
        leading={<AuthMiniMark label="@" />}
        onPress={() => {
          router.push({ pathname: '/(auth)/sign-up-name', params: authParams });
        }}
      >
        {tDynamic('auth.createWithEmail')}
      </AuthButton>

      {errorMessage ? <AuthErrorMessage>{errorMessage}</AuthErrorMessage> : null}
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  buttonStack: {
    gap: 12,
  },
  footerStack: {
    gap: 14,
  },
  footerLink: {
    color: authColors.secondary,
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '800',
  },
});
