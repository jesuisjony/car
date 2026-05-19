import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { type SupportedPhoneCountry } from '@car/shared';

import {
  AuthButton,
  AuthErrorMessage,
  AuthInput,
  AuthProgressBar,
  AuthScreen,
  AuthTitleBlock,
  PaperAuthHeader,
  authColors,
} from '../../src/components/auth/PaperAuthFlow';
import { captureAnalyticsEvent, identifyAnalyticsUser } from '../../src/lib/analytics';
import { signUpWithEmail } from '../../src/lib/auth';

export default function SignUpPasswordScreen(): JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{
    fullName?: string;
    email?: string;
    phoneCountry?: string;
    phoneNumber?: string;
  }>();
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (): Promise<void> => {
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const response = await signUpWithEmail({
        fullName: params.fullName ?? 'Nuevo usuario',
        email: params.email ?? `usuario${Date.now()}@example.com`,
        password,
        dni: '00000000',
        phoneCountry: (params.phoneCountry as SupportedPhoneCountry | undefined) ?? 'AR',
        phoneNumber: params.phoneNumber ?? undefined,
      });
      captureAnalyticsEvent('entry account sign up completed', {
        source: 'sign_up_password_screen',
      });
      identifyAnalyticsUser(response.user.id, {
        authProvider: 'email_password',
        hasPhoneNumber: Boolean(response.user.phoneNumber),
        phoneNumberVerified: Boolean(response.user.phoneNumberVerified),
        verificationStatus: response.user.verificationStatus ?? null,
      });
      router.replace('/(root)/(tabs)');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No pudimos crear la cuenta');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthScreen
      footer={
        <AuthButton
          disabled={password.length < 8 || isSubmitting}
          onPress={() => {
            void handleSubmit();
          }}
        >
          {isSubmitting ? 'Creando cuenta...' : 'Crear cuenta'}
        </AuthButton>
      }
    >
      <PaperAuthHeader stepText="Paso 5 de 5" onBackPress={() => router.back()} />
      <AuthProgressBar step={5} total={5} />

      <View style={{ gap: 24 }}>
        <AuthTitleBlock
          compact
          title="Creá una contraseña"
          subtitle="Usá al menos 8 caracteres para proteger tu cuenta."
        />

        <View style={{ gap: 12 }}>
          <AuthInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="Contraseña"
          />

          <View style={styles.strengthTrack}>
            <View style={styles.strengthSegment} />
            <View style={styles.strengthSegment} />
            <View style={styles.strengthSegment} />
          </View>
          <Text style={styles.strengthText}>Seguridad buena</Text>
        </View>

        {errorMessage ? <AuthErrorMessage>{errorMessage}</AuthErrorMessage> : null}
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  strengthTrack: {
    flexDirection: 'row',
    gap: 8,
  },
  strengthSegment: {
    flex: 1,
    height: 8,
    borderRadius: 999,
    backgroundColor: authColors.action,
  },
  strengthText: {
    color: authColors.primary,
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '900',
  },
});
