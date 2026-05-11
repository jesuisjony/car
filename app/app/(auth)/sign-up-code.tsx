import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { normalizePhoneNumberForCountry, type SupportedPhoneCountry } from '@car/shared';

import { AuthHeader, AuthProgressBar } from '../../src/components/auth';
import { verifyPhoneOtp } from '../../src/lib/auth';
import { setSessionTokens } from '../../src/store/session';

const RESEND_SECONDS = 30;

export default function SignUpCodeScreen(): JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{
    fullName?: string;
    email?: string;
    mode?: string;
    phoneCountry?: string;
    phoneNumber?: string;
  }>();
  const insets = useSafeAreaInsets();
  const [code, setCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(RESEND_SECONDS);

  const mode = params.mode === 'social' ? 'social' : 'email';
  const maskedPhone = params.phoneNumber
    ? `${params.phoneNumber.slice(0, 4)}${'*'.repeat(Math.max(0, params.phoneNumber.length - 6))}${params.phoneNumber.slice(-2)}`
    : '';

  useEffect(() => {
    if (resendTimer <= 0) return;
    const timeout = setTimeout(() => setResendTimer((v) => Math.max(0, v - 1)), 1000);
    return () => clearTimeout(timeout);
  }, [resendTimer]);

  const handleContinue = async (): Promise<void> => {
    setErrorMessage(null);
    setIsSubmitting(true);
    const country = (params.phoneCountry as SupportedPhoneCountry | undefined) ?? 'AR';
    const normalizedPhone = normalizePhoneNumberForCountry(params.phoneNumber ?? '', country);

    if (!normalizedPhone && !__DEV__) {
      setErrorMessage('Numero invalido para validar OTP');
      setIsSubmitting(false);
      return;
    }

    if (normalizedPhone) {
      try {
        await verifyPhoneOtp(normalizedPhone, code);
      } catch (error) {
        if (!__DEV__) {
          setErrorMessage(error instanceof Error ? error.message : 'Codigo invalido o vencido');
          setIsSubmitting(false);
          return;
        }
      }
    }

    if (mode === 'social') {
      setSessionTokens({
        accessToken: `demo-social-${Date.now()}`,
        refreshToken: `demo-social-refresh-${Date.now()}`,
      });
      router.replace('/(root)/(tabs)');
      return;
    }

    router.push({
      pathname: '/(auth)/sign-up-password',
      params: {
        fullName: params.fullName,
        email: params.email,
        phoneCountry: params.phoneCountry,
        phoneNumber: params.phoneNumber,
      },
    });
  };

  return (
    <View
      className="flex-1 bg-cream-50 px-6"
      style={{ paddingTop: insets.top + 18, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <AuthHeader stepText="Paso 4 de 5" onBackPress={() => router.back()} />
        <AuthProgressBar step={4} total={5} />

        <View style={{ gap: 8, marginTop: 24 }}>
          <Text
            className="text-[34px] font-black text-primary-600"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 40,
            }}
          >
            Ingresá el código
          </Text>
          <Text
            className="text-[15px] font-semibold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-SemiBold', lineHeight: 22 }}
          >
            Enviamos un SMS a +54 9 {maskedPhone || 'tu teléfono'}.
          </Text>
        </View>

        <TextInput
          value={code}
          onChangeText={setCode}
          keyboardType="number-pad"
          placeholder="123456"
          maxLength={6}
          className="h-[60px] rounded-xl border border-primary-600 bg-white px-4 text-center text-2xl font-extrabold tracking-[8px] text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          placeholderTextColor="#9FAFC5"
        />

        {errorMessage ? <Text className="text-sm text-error">{errorMessage}</Text> : null}
      </View>

      <View className="flex-1" />

      <View style={{ gap: 12 }}>
        <Pressable
          disabled={code.trim().length < 4 || isSubmitting}
          onPress={() => {
            void handleContinue();
          }}
          className="h-[54px] items-center justify-center rounded-2xl bg-primary-600 disabled:opacity-40"
        >
          <Text
            className="text-base font-extrabold text-white"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            {isSubmitting ? 'Validando...' : 'Verificar'}
          </Text>
        </Pressable>

        <Pressable
          disabled={resendTimer > 0 || isSubmitting}
          onPress={() => {
            setResendTimer(RESEND_SECONDS);
          }}
        >
          <Text
            className="text-center text-[15px] font-extrabold text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            {resendTimer > 0 ? `Reenviar código en ${resendTimer}s` : 'Reenviar código'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
