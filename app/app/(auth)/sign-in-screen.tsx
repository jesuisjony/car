import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  AuthButton,
  AuthDivider,
  AuthErrorMessage,
  AuthMiniMark,
  AuthScreen,
  AuthTitleBlock,
  PaperAuthHeader,
  authColors,
} from '../../src/components/auth/PaperAuthFlow';
import { captureAnalyticsEvent } from '../../src/lib/analytics';
import { startSocialSignIn } from '../../src/lib/auth';

export default function SignInScreen(): JSX.Element {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittingProvider, setSubmittingProvider] = useState<'apple' | 'google' | null>(null);

  const handleSocialStart = async (provider: 'apple' | 'google'): Promise<void> => {
    setErrorMessage(null);
    setSubmittingProvider(provider);
    try {
      await startSocialSignIn(provider);
      captureAnalyticsEvent('social auth started', { source: 'entry_account_sign_in', provider });
      router.replace('/(root)/(tabs)');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No pudimos iniciar este proveedor');
    } finally {
      setSubmittingProvider(null);
    }
  };

  return (
    <AuthScreen
      footer={
        <Link href="/(auth)/sign-up" asChild>
          <Text style={styles.footerLink}>¿No tenés cuenta? Crear cuenta</Text>
        </Link>
      }
    >
      <PaperAuthHeader onBackPress={() => router.back()} />

      <AuthTitleBlock
        title="Iniciar sesión"
        subtitle="Entrá con tu cuenta para buscar viajes, ofrecer asientos y gestionar tus pagos."
      />

      <View style={styles.buttonStack}>
        <AuthButton
          onPress={() => {
            void handleSocialStart('apple');
          }}
          disabled={submittingProvider !== null}
          leading={<Text style={styles.primaryIcon}>A</Text>}
        >
          {submittingProvider === 'apple' ? 'Abriendo Apple...' : 'Continuar con Apple'}
        </AuthButton>

        <AuthButton
          variant="secondary"
          onPress={() => {
            void handleSocialStart('google');
          }}
          disabled={submittingProvider !== null}
          leading={<AuthMiniMark label="G" />}
        >
          {submittingProvider === 'google' ? 'Abriendo Google...' : 'Continuar con Google'}
        </AuthButton>
      </View>

      <AuthDivider />

      <Link href="/(auth)/sign-in-email" asChild>
        <AuthButton variant="secondary" leading={<AuthMiniMark label="@" />}>
          Continuar con email
        </AuthButton>
      </Link>

      {errorMessage ? <AuthErrorMessage>{errorMessage}</AuthErrorMessage> : null}
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  buttonStack: {
    gap: 12,
  },
  primaryIcon: {
    color: authColors.surface,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '900',
  },
  footerLink: {
    color: authColors.secondary,
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '800',
  },
});
