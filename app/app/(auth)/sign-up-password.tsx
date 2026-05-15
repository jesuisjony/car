import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type SupportedPhoneCountry } from '@car/shared';

import { AuthHeader, AuthProgressBar } from '../../src/components/auth';
import { captureAnalyticsEvent, identifyAnalyticsUser } from '../../src/lib/analytics';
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
  const insets = useSafeAreaInsets();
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
      setSessionTokens({ accessToken: response.session.id, refreshToken: response.session.id });
      identifyAnalyticsUser(response.user.id, {
        authProvider: 'email_password',
        hasPhoneNumber: Boolean(response.user.phoneNumber),
        phoneNumberVerified: Boolean(response.user.phoneNumberVerified),
        verificationStatus: response.user.verificationStatus ?? null,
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
    <View
      className="flex-1 bg-cream-50 px-6"
      style={{ paddingTop: insets.top + 18, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <AuthHeader stepText="Paso 5 de 5" onBackPress={() => router.back()} />
        <AuthProgressBar step={5} total={5} />

        <View style={{ gap: 8, marginTop: 24 }}>
          <Text
            className="text-[34px] font-black text-primary-600"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 40,
            }}
          >
            Creá una contraseña
          </Text>
          <Text
            className="text-[15px] font-semibold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-SemiBold', lineHeight: 22 }}
          >
            Usá al menos 8 caracteres.
          </Text>
        </View>

        <TextInput
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder="Contraseña"
          className="h-[60px] rounded-xl border border-primary-600 bg-white px-4 text-lg font-extrabold text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          placeholderTextColor="#9FAFC5"
        />

        {errorMessage ? <Text className="text-sm text-error">{errorMessage}</Text> : null}
      </View>

      <View className="flex-1" />

      <Pressable
        disabled={password.length < 8 || isSubmitting}
        onPress={() => {
          void handleSubmit();
        }}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600 disabled:opacity-40"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          {isSubmitting ? 'Creando cuenta...' : 'Finalizar'}
        </Text>
      </Pressable>
    </View>
  );
}
