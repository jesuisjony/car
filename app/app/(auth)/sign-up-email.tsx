import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import {
  AuthButton,
  AuthInput,
  AuthProgressBar,
  AuthScreen,
  AuthTitleBlock,
  PaperAuthHeader,
} from '../../src/components/auth/PaperAuthFlow';

export default function SignUpEmailScreen(): JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{ fullName?: string }>();
  const fullName = params.fullName ?? '';
  const [email, setEmail] = useState('');

  return (
    <AuthScreen
      footer={
        <AuthButton
          disabled={!email.includes('@')}
          onPress={() => {
            router.push({ pathname: '/(auth)/sign-up-phone', params: { fullName, email } });
          }}
        >
          Continuar
        </AuthButton>
      }
    >
      <PaperAuthHeader stepText="Paso 2 de 5" onBackPress={() => router.back()} />
      <AuthProgressBar step={2} total={5} />

      <View style={{ gap: 24 }}>
        <AuthTitleBlock
          compact
          title="¿Cuál es tu email?"
          subtitle="Lo usamos para confirmaciones de reservas y recibos."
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
