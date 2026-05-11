import { Link, useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState } from 'react';

import { AuthHeader } from '../../src/components/auth';
import { captureAnalyticsEvent } from '../../src/lib/analytics';
import { startSocialSignIn } from '../../src/lib/auth';

export default function SignUpScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [providerSubmitting, setProviderSubmitting] = useState<'apple' | 'google' | null>(null);

  const handleSocialStart = async (provider: 'apple' | 'google'): Promise<void> => {
    setErrorMessage(null);
    setProviderSubmitting(provider);
    try {
      await startSocialSignIn(provider);
      captureAnalyticsEvent('social signup started', { source: 'entry_account_sign_up', provider });
      router.push({ pathname: '/(auth)/sign-up-phone', params: { mode: 'social' } });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No pudimos iniciar este proveedor');
    } finally {
      setProviderSubmitting(null);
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
            Creá tu cuenta
          </Text>
          <Text
            className="text-[15px] font-semibold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-SemiBold', lineHeight: 22 }}
          >
            Elegí cómo querés empezar. Después vamos paso a paso con tus datos.
          </Text>
        </View>

        <View style={{ gap: 12 }}>
          <Pressable
            onPress={() => {
              void handleSocialStart('apple');
            }}
            disabled={providerSubmitting !== null}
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
              {providerSubmitting === 'apple' ? 'Abriendo Apple...' : 'Crear con Apple'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              void handleSocialStart('google');
            }}
            disabled={providerSubmitting !== null}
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
              {providerSubmitting === 'google' ? 'Abriendo Google...' : 'Crear con Google'}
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

        <Link href="/(auth)/sign-up-name" asChild>
          <Pressable className="h-[54px] items-center justify-center rounded-lg border border-warm-200 bg-white">
            <Text
              className="text-base font-extrabold text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              Crear con email
            </Text>
          </Pressable>
        </Link>

        {errorMessage ? <Text className="text-sm text-error">{errorMessage}</Text> : null}
      </View>

      <View className="flex-1" />

      <View className="rounded-2xl border border-mint-200 bg-mint-50 p-4">
        <Text
          className="text-[13px] font-bold text-mint-700"
          style={{ fontFamily: 'PlusJakartaSans-Bold', lineHeight: 18 }}
        >
          Tu perfil, pagos e identidad quedan protegidos mientras viajás.
        </Text>
      </View>
    </View>
  );
}
