import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthHeader } from '../../src/components/auth';
import { captureAnalyticsEvent, identifyAnalyticsUser } from '../../src/lib/analytics';
import { signInWithEmail } from '../../src/lib/auth';
import { setSessionTokens } from '../../src/store/session';

export default function SignInPasswordScreen(): JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();
  const email = params.email ?? '';
  const insets = useSafeAreaInsets();
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (): Promise<void> => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const response = await signInWithEmail({ email, password });
      setSessionTokens({ accessToken: response.session.id, refreshToken: response.session.id });
      identifyAnalyticsUser(response.user.id, {
        authProvider: 'email_password',
        hasPhoneNumber: Boolean(response.user.phoneNumber),
        phoneNumberVerified: Boolean(response.user.phoneNumberVerified),
        verificationStatus: response.user.verificationStatus ?? null,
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
            Ingresá tu contraseña
          </Text>
          <Text
            className="text-[15px] font-semibold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-SemiBold', lineHeight: 22 }}
          >
            Cuenta: {email || 'sin email cargado'}
          </Text>
        </View>

        <TextInput
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder="Tu contraseña"
          className="h-[60px] rounded-xl border border-primary-600 bg-white px-4 text-lg font-extrabold text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          placeholderTextColor="#9FAFC5"
        />

        {errorMessage ? <Text className="text-sm text-error">{errorMessage}</Text> : null}
      </View>

      <View className="flex-1" />

      <Pressable
        disabled={!email || password.length < 8 || isSubmitting}
        onPress={() => {
          void handleSubmit();
        }}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600 disabled:opacity-40"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          {isSubmitting ? 'Ingresando...' : 'Continuar'}
        </Text>
      </Pressable>
    </View>
  );
}
