import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import {
  AuthButton,
  AuthInput,
  AuthScreen,
  AuthTitleBlock,
  PaperAuthHeader,
} from '../../src/components/auth/PaperAuthFlow';

export default function SignInEmailScreen(): JSX.Element {
  const router = useRouter();
  const [email, setEmail] = useState('');

  return (
    <AuthScreen
      footer={
        <AuthButton
          disabled={!email.includes('@')}
          onPress={() => {
            router.push({ pathname: '/(auth)/sign-in-password', params: { email } });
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
          subtitle="Lo usamos para ubicar tu cuenta antes de pedir la clave."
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
