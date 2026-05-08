import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { captureAnalyticsEvent } from '../../src/lib/analytics';
import { startSocialSignIn } from '../../src/lib/auth';

export default function SignInScreen(): JSX.Element {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittingProvider, setSubmittingProvider] = useState<
    'apple' | 'google' | 'telegram' | null
  >(null);

  const handleSocialStart = async (provider: 'apple' | 'google' | 'telegram'): Promise<void> => {
    setErrorMessage(null);
    setSubmittingProvider(provider);

    try {
      await startSocialSignIn(provider);
      captureAnalyticsEvent('social auth started', {
        source: 'entry_account_sign_in',
        provider,
      });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No pudimos iniciar este proveedor');
    } finally {
      setSubmittingProvider(null);
    }
  };

  return (
    <View className="flex-1 justify-between bg-cream-50 px-6 py-10">
      <View>
        <Text className="text-xs font-semibold uppercase tracking-wide text-primary-500">
          01a · Iniciar sesión
        </Text>
        <Text className="mt-3 text-3xl font-bold text-primary-900">Elegí cómo querés entrar</Text>
        <Text className="mt-3 text-base leading-6 text-gray-600">
          Si venís con email, te guiamos paso por paso para mantenerlo simple.
        </Text>

        {errorMessage ? <Text className="mt-4 text-sm text-error">{errorMessage}</Text> : null}

        <View className="mt-8 gap-3">
          <Pressable
            onPress={() => {
              void handleSocialStart('apple');
            }}
            disabled={submittingProvider !== null}
            className="rounded-xl border border-primary-200 bg-white px-4 py-3"
          >
            <Text className="text-center font-semibold text-primary-900">
              {submittingProvider === 'apple' ? 'Abriendo Apple...' : 'Continuar con Apple'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              void handleSocialStart('google');
            }}
            disabled={submittingProvider !== null}
            className="rounded-xl border border-primary-200 bg-white px-4 py-3"
          >
            <Text className="text-center font-semibold text-primary-900">
              {submittingProvider === 'google' ? 'Abriendo Google...' : 'Continuar con Google'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              void handleSocialStart('telegram');
            }}
            disabled={submittingProvider !== null}
            className="rounded-xl border border-primary-200 bg-white px-4 py-3"
          >
            <Text className="text-center font-semibold text-primary-900">
              {submittingProvider === 'telegram'
                ? 'Abriendo Telegram...'
                : 'Continuar con Telegram'}
            </Text>
          </Pressable>
        </View>
      </View>

      <View className="gap-3">
        <Link href="/(auth)/sign-in-email" asChild>
          <Pressable className="rounded-xl bg-primary-600 px-4 py-3">
            <Text className="text-center font-semibold text-white">Continuar con email</Text>
          </Pressable>
        </Link>
        <Link href="/(auth)/sign-up" className="text-center text-sm font-semibold text-primary-700">
          ¿No tenés cuenta? Crear cuenta
        </Link>
      </View>
    </View>
  );
}
