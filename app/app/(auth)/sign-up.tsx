import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  AuthButton,
  AuthDivider,
  AuthErrorMessage,
  AuthMiniMark,
  AuthNotice,
  AuthScreen,
  AuthTitleBlock,
  PaperAuthHeader,
  authColors,
} from '../../src/components/auth/PaperAuthFlow';
import { captureAnalyticsEvent } from '../../src/lib/analytics';
import { startSocialSignIn } from '../../src/lib/auth';

export default function SignUpScreen(): JSX.Element {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [providerSubmitting, setProviderSubmitting] = useState<'apple' | 'google' | null>(null);

  const handleSocialStart = async (provider: 'apple' | 'google'): Promise<void> => {
    setErrorMessage(null);
    setProviderSubmitting(provider);
    try {
      await startSocialSignIn(provider);
      captureAnalyticsEvent('social signup started', { source: 'entry_account_sign_up', provider });
      router.replace('/(root)/(tabs)');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No pudimos iniciar este proveedor');
    } finally {
      setProviderSubmitting(null);
    }
  };

  return (
    <AuthScreen
      footer={
        <AuthNotice>Tu perfil, pagos e identidad quedan protegidos mientras viajás.</AuthNotice>
      }
    >
      <PaperAuthHeader onBackPress={() => router.back()} />

      <AuthTitleBlock
        title="Creá tu cuenta"
        subtitle="Elegí cómo querés empezar. Después vamos paso a paso con tus datos."
      />

      <View style={styles.buttonStack}>
        <AuthButton
          onPress={() => {
            void handleSocialStart('apple');
          }}
          disabled={providerSubmitting !== null}
          leading={<Text style={styles.primaryIcon}>A</Text>}
        >
          {providerSubmitting === 'apple' ? 'Abriendo Apple...' : 'Crear con Apple'}
        </AuthButton>

        <AuthButton
          variant="secondary"
          onPress={() => {
            void handleSocialStart('google');
          }}
          disabled={providerSubmitting !== null}
          leading={<AuthMiniMark label="G" />}
        >
          {providerSubmitting === 'google' ? 'Abriendo Google...' : 'Crear con Google'}
        </AuthButton>
      </View>

      <AuthDivider />

      <Link href="/(auth)/sign-up-name" asChild>
        <AuthButton variant="secondary">Crear con email</AuthButton>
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
});
