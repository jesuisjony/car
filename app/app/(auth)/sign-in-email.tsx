import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import {
  AuthButton,
  AuthInput,
  AuthScreen,
  AuthTitleBlock,
  PaperAuthHeader,
} from '../../src/components/auth/PaperAuthFlow';
import { getAuthEntryIntent, getAuthRedirectParam } from '../../src/lib/authRedirect';

export default function SignInEmailScreen(): JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{ intent?: string; next?: string }>();
  const intent = getAuthEntryIntent(params.intent);
  const next = getAuthRedirectParam(params.next);
  const [email, setEmail] = useState('');

  return (
    <AuthScreen
      footer={
        <AuthButton
          disabled={!email.includes('@')}
          onPress={() => {
            router.push({ pathname: '/(auth)/sign-in-password', params: { email, intent, next } });
          }}
        >
          Continuar
        </AuthButton>
      }
    >
      <PaperAuthHeader onBackPress={() => router.back()} />

      <View style={{ gap: 24 }}>
        <AuthTitleBlock
          title="¿Cuál es tu email?"
          subtitle={
            intent === 'verification'
              ? 'Lo usamos para encontrar tu cuenta antes de continuar la verificación.'
              : 'Lo usamos para ubicar tu cuenta antes de pedir la clave.'
          }
        />

        <AuthInput
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="tu@email.com"
        />
      </View>
    </AuthScreen>
  );
}
