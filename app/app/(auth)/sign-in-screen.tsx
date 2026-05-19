import { Link, useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthHeader } from '../../src/components/auth';
import { captureAnalyticsEvent } from '../../src/lib/analytics';
import { startSocialSignIn } from '../../src/lib/auth';
import { useState } from 'react';

export default function SignInScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittingProvider, setSubmittingProvider] = useState<'apple' | 'google' | null>(null);

  const handleSocialStart = async (provider: 'apple' | 'google'): Promise<void> => {
    setErrorMessage(null);
    setSubmittingProvider(provider);
    try {
      await startSocialSignIn(provider);
      captureAnalyticsEvent('social auth started', { source: 'entry_account_sign_in', provider });
      router.replace('/(root)/(tabs)');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No pudimos iniciar este proveedor');
    } finally {
      setSubmittingProvider(null);
    }
  };

  return (
    <View
      className="flex-1 bg-cream-50 px-6"
      style={{ paddingTop: insets.top + 18, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <AuthHeader onBackPress={() => router.back()} />

        <View style={{ gap: 8 }}>
          <Text
            className="text-[34px] font-black text-primary-600"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 40,
            }}
          >
            Iniciar sesión
          </Text>
          <Text
            className="text-[15px] font-semibold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-SemiBold', lineHeight: 22 }}
          >
            Entrá con tu cuenta para buscar viajes, ofrecer asientos y gestionar tus pagos.
          </Text>
        </View>

        <View style={{ gap: 12 }}>
          <Pressable
            onPress={() => {
              void handleSocialStart('apple');
            }}
            disabled={submittingProvider !== null}
            className="h-[54px] flex-row items-center justify-center gap-3 rounded-lg bg-primary-600 disabled:opacity-60"
          >
            <Text
              className="text-lg font-black text-white"
              style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            >
              A
            </Text>
            <Text
              className="text-base font-extrabold text-white"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              {submittingProvider === 'apple' ? 'Abriendo Apple...' : 'Continuar con Apple'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              void handleSocialStart('google');
            }}
            disabled={submittingProvider !== null}
            className="h-[54px] flex-row items-center justify-center gap-3 rounded-lg border border-warm-200 bg-white disabled:opacity-60"
          >
            <View className="flex size-6 items-center justify-center rounded-full border border-primary-200 bg-primary-50">
              <Text
                className="text-sm font-black text-primary-600"
                style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
              >
                G
              </Text>
            </View>
            <Text
              className="text-base font-extrabold text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              {submittingProvider === 'google' ? 'Abriendo Google...' : 'Continuar con Google'}
            </Text>
          </Pressable>
        </View>

        <View className="flex-row items-center gap-3">
          <View className="h-px flex-1 bg-warm-200" />
          <Text
            className="text-xs font-extrabold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            O
          </Text>
          <View className="h-px flex-1 bg-warm-200" />
        </View>

        <Link href="/(auth)/sign-in-email" asChild>
          <Pressable className="h-[54px] flex-row items-center justify-center gap-3 rounded-lg border border-warm-200 bg-white">
            <View className="flex size-6 items-center justify-center rounded-xl border border-warm-200">
              <Text
                className="text-[13px] font-black text-primary-600"
                style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
              >
                @
              </Text>
            </View>
            <Text
              className="text-base font-extrabold text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              Continuar con email
            </Text>
          </Pressable>
        </Link>

        {errorMessage ? <Text className="text-sm text-error">{errorMessage}</Text> : null}
      </View>

      <View className="flex-1" />

      <Link href="/(auth)/sign-up" asChild>
        <Text
          className="text-center text-sm font-bold text-warm-600"
          style={{ fontFamily: 'PlusJakartaSans-Bold' }}
        >
          ¿No tenés cuenta? Crear cuenta
        </Text>
      </Link>
    </View>
  );
}
