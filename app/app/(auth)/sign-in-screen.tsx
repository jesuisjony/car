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
import {
  getAuthEntryIntent,
  getAuthRedirectHref,
  getAuthRedirectParam,
} from '../../src/lib/authRedirect';

export default function SignInScreen(): JSX.Element {
  const router = useRouter();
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
      setErrorMessage(error instanceof Error ? error.message : 'No pudimos iniciar este proveedor');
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
          ¿No tenés cuenta? Crear cuenta
        </Text>
      }
    >
      <PaperAuthHeader onBackPress={() => router.back()} />

      <AuthTitleBlock
        title={intent === 'verification' ? 'Iniciá sesión para verificarte' : 'Iniciar sesión'}
        subtitle={
          intent === 'verification'
            ? 'Entrá con tu cuenta y te llevamos directo al siguiente paso de verificación.'
            : 'Entrá con tu cuenta para buscar viajes, ofrecer asientos y gestionar tus pagos.'
        }
      />

      <View style={styles.buttonStack}>
        <AuthButton
          onPress={() => {
            void handleSocialStart('apple');
          }}
          disabled={submittingProvider !== null}
          leading={<AuthAppleIcon inverted />}
        >
          {submittingProvider === 'apple' ? 'Abriendo Apple...' : 'Continuar con Apple'}
        </AuthButton>

        <AuthButton
          variant="secondary"
          onPress={() => {
            void handleSocialStart('google');
          }}
          disabled={submittingProvider !== null}
          leading={<AuthGoogleIcon />}
        >
          {submittingProvider === 'google' ? 'Abriendo Google...' : 'Continuar con Google'}
        </AuthButton>
      </View>

      <AuthDivider />

      <AuthButton
        variant="secondary"
        leading={<AuthMiniMark label="@" />}
        onPress={() => {
          router.push({ pathname: '/(auth)/sign-in-email', params: authParams });
        }}
      >
        Continuar con email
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
