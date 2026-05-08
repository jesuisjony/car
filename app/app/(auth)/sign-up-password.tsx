import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { type SupportedPhoneCountry } from '@car/shared';

import { captureAnalyticsEvent } from '../../src/lib/analytics';
import { signUpWithEmail } from '../../src/lib/auth';
import { setSessionTokens } from '../../src/store/session';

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

      setSessionTokens({
        accessToken: response.session.id,
        refreshToken: response.session.id,
      });

      router.replace('/(root)/(tabs)');
    } catch (error) {
      if (__DEV__) {
        setSessionTokens({
          accessToken: `demo-signup-${Date.now()}`,
          refreshToken: `demo-signup-refresh-${Date.now()}`,
        });
        router.replace('/(root)/(tabs)');
        return;
      }

      setErrorMessage(error instanceof Error ? error.message : 'No pudimos crear la cuenta');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View className="flex-1 justify-between bg-cream-50 px-6 py-10">
      <View>
        <Text className="text-xs font-semibold uppercase tracking-wide text-primary-500">
          01i · Cuenta · Contraseña
        </Text>
        <Text className="mt-3 text-3xl font-bold text-primary-900">Crea una contraseña</Text>
        <Text className="mt-3 text-base text-gray-600">Usa al menos 8 caracteres.</Text>

        <TextInput
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder="Contraseña"
          className="mt-8 rounded-xl border border-gray-300 bg-white px-4 py-3"
        />

        {errorMessage ? <Text className="mt-3 text-sm text-error">{errorMessage}</Text> : null}
      </View>

      <Pressable
        disabled={password.length < 8 || isSubmitting}
        onPress={() => {
          void handleSubmit();
        }}
        className="rounded-xl bg-primary-600 px-4 py-3 disabled:opacity-40"
      >
        <Text className="text-center font-semibold text-white">
          {isSubmitting ? 'Creando cuenta...' : 'Finalizar'}
        </Text>
      </Pressable>
    </View>
  );
}
