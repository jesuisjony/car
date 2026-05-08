import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { captureAnalyticsEvent } from '../../src/lib/analytics';
import { signInWithEmail } from '../../src/lib/auth';
import { setSessionTokens } from '../../src/store/session';

export default function SignInPasswordScreen(): JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();
  const email = params.email ?? '';
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (): Promise<void> => {
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await signInWithEmail({
        email,
        password,
      });

      setSessionTokens({
        accessToken: response.session.id,
        refreshToken: response.session.id,
      });

      captureAnalyticsEvent('entry account sign in completed', {
        source: 'sign_in_password_screen',
      });

      router.replace('/(root)/(tabs)');
    } catch (error) {
      if (__DEV__) {
        setSessionTokens({
          accessToken: `demo-access-${email || 'user'}`,
          refreshToken: 'demo-refresh-token',
        });
        router.replace('/(root)/(tabs)');
        return;
      }

      setErrorMessage(error instanceof Error ? error.message : 'No pudimos iniciar sesion');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View className="flex-1 justify-between bg-cream-50 px-6 py-10">
      <View>
        <Text className="text-xs font-semibold uppercase tracking-wide text-primary-500">
          01c · Login · Contraseña
        </Text>
        <Text className="mt-3 text-3xl font-bold text-primary-900">Ingresa tu contraseña</Text>
        <Text className="mt-3 text-base text-gray-600">Cuenta: {email || 'sin email cargado'}</Text>

        <TextInput
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder="Tu contraseña"
          className="mt-8 rounded-xl border border-gray-300 bg-white px-4 py-3"
        />

        {errorMessage ? <Text className="mt-3 text-sm text-error">{errorMessage}</Text> : null}
      </View>

      <View className="gap-3">
        <Pressable
          disabled={!email || password.length < 8 || isSubmitting}
          onPress={() => {
            void handleSubmit();
          }}
          className="rounded-xl bg-primary-600 px-4 py-3 disabled:opacity-40"
        >
          <Text className="text-center font-semibold text-white">
            {isSubmitting ? 'Ingresando...' : 'Continuar'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
