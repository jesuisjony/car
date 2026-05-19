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

export default function SignUpNameScreen(): JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string }>();
  const mode = params.mode === 'social' ? 'social' : 'email';
  const [fullName, setFullName] = useState('');

  return (
    <AuthScreen
      footer={
        <AuthButton
          disabled={fullName.trim().length < 2}
          onPress={() => {
            if (mode === 'social') {
              router.push({ pathname: '/(auth)/sign-up-phone', params: { fullName, mode } });
              return;
            }
            router.push({ pathname: '/(auth)/sign-up-email', params: { fullName } });
          }}
        >
          Continuar
        </AuthButton>
      }
    >
      <PaperAuthHeader stepText="Paso 1 de 5" onBackPress={() => router.back()} />
      <AuthProgressBar step={1} total={5} />

      <View style={{ gap: 24 }}>
        <AuthTitleBlock
          compact
          title="¿Cómo te llamás?"
          subtitle="Usá el nombre de tu documento. Lo vamos a mostrar en tu perfil."
        />

        <AuthInput
          value={fullName}
          onChangeText={setFullName}
          autoCapitalize="words"
          placeholder="Nombre y apellido"
        />
      </View>
    </AuthScreen>
  );
}
