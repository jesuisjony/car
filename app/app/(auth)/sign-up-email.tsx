import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import {
  AuthButton,
  AuthErrorMessage,
  AuthInput,
  AuthProgressBar,
  AuthScreen,
  AuthTitleBlock,
  PaperAuthHeader,
} from '../../src/components/auth/PaperAuthFlow';
import { sendSignupEmailOtp } from '../../src/lib/auth';
import { getAuthEntryIntent, getAuthRedirectParam } from '../../src/lib/authRedirect';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignUpEmailScreen(): JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{
    fullName?: string;
    intent?: string;
    mode?: string;
    next?: string;
  }>();
  const fullName = params.fullName ?? '';
  const intent = getAuthEntryIntent(params.intent);
  const next = getAuthRedirectParam(params.next);
  const isProfileEmailUpdate = params.mode === 'profile-email';
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const normalizedEmail = email.trim();
  const isEmailValid = EMAIL_PATTERN.test(normalizedEmail);

  const handleContinue = async (): Promise<void> => {
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await sendSignupEmailOtp(normalizedEmail);
      router.push({
        pathname: '/(auth)/sign-up-email-code',
        params: {
          fullName,
          email: normalizedEmail,
          intent,
          mode: params.mode,
          next,
          phase: isProfileEmailUpdate ? 'profile-email' : 'pre',
        },
      });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No pudimos enviar el código');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthScreen
      footer={
        <AuthButton
          disabled={!isEmailValid || isSubmitting}
          onPress={() => {
            void handleContinue();
          }}
        >
          {isSubmitting ? 'Enviando código...' : 'Continuar'}
        </AuthButton>
      }
    >
      <PaperAuthHeader
        stepText={isProfileEmailUpdate ? 'Email' : 'Paso 2 de 6'}
        onBackPress={() => router.back()}
      />
      {isProfileEmailUpdate ? null : <AuthProgressBar step={2} total={6} />}

      <View style={{ gap: 24 }}>
        <AuthTitleBlock
          compact
          title={isProfileEmailUpdate ? 'Ingresá tu nuevo correo' : '¿Cuál es tu email?'}
          subtitle={
            isProfileEmailUpdate
              ? 'Te mandamos un código para confirmar el cambio.'
              : intent === 'verification'
                ? 'Lo usamos para guardar tu verificación y avisarte el resultado.'
                : 'Lo usamos para confirmaciones de reservas y recibos.'
          }
        />

        <AuthInput
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="tu@email.com"
        />

        {errorMessage ? <AuthErrorMessage>{errorMessage}</AuthErrorMessage> : null}
      </View>
    </AuthScreen>
  );
}
