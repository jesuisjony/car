import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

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
      captureAnalyticsEvent('social signup started', {
        source: 'entry_account_sign_up',
        provider,
      });

      router.push({
        pathname: '/(auth)/sign-up-phone',
        params: {
          mode: 'social',
        },
      });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No pudimos iniciar este proveedor');
    } finally {
      setProviderSubmitting(null);
    }
  };

  return (
    <View className="flex-1 justify-between bg-cream-50 px-6 py-10">
      <View>
        <Text className="text-xs font-semibold uppercase tracking-wide text-primary-500">
          01d · Crear cuenta
        </Text>
        <Text className="mt-3 text-3xl font-bold text-primary-900">
          Crea tu cuenta en pocos pasos
        </Text>
        <Text className="mt-3 text-base leading-6 text-gray-600">
          Si elegís Apple o Google, usamos los datos disponibles del proveedor y solo te pedimos lo
          que falte.
        </Text>

        {errorMessage ? <Text className="mt-4 text-sm text-error">{errorMessage}</Text> : null}

        <View className="mt-8 gap-3">
          <Pressable
            onPress={() => {
              void handleSocialStart('apple');
            }}
            disabled={providerSubmitting !== null}
            className="rounded-xl border border-primary-200 bg-white px-4 py-3"
          >
            <Text className="text-center font-semibold text-primary-900">
              {providerSubmitting === 'apple' ? 'Abriendo Apple...' : 'Continuar con Apple'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              void handleSocialStart('google');
            }}
            disabled={providerSubmitting !== null}
            className="rounded-xl border border-primary-200 bg-white px-4 py-3"
          >
            <Text className="text-center font-semibold text-primary-900">
              {providerSubmitting === 'google' ? 'Abriendo Google...' : 'Continuar con Google'}
            </Text>
          </Pressable>
        </View>
      </View>

      <View className="gap-3">
        <Link href="/(auth)/sign-up-name" asChild>
          <Pressable className="rounded-xl bg-primary-600 px-4 py-3">
            <Text className="text-center font-semibold text-white">Continuar con email</Text>
          </Pressable>
        </Link>
        <Link href="/(auth)/sign-in" className="text-center text-sm font-semibold text-primary-700">
          Ya tengo cuenta
        </Link>
      </View>
    </View>
  );
}
