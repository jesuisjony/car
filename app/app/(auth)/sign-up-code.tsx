import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { normalizePhoneNumberForCountry, type SupportedPhoneCountry } from '@car/shared';

import { verifyPhoneOtp } from '../../src/lib/auth';
import { setSessionTokens } from '../../src/store/session';

export default function SignUpCodeScreen(): JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{
    fullName?: string;
    email?: string;
    mode?: string;
    phoneCountry?: string;
    phoneNumber?: string;
  }>();
  const [code, setCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const mode = params.mode === 'social' ? 'social' : 'email';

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
    <View className="flex-1 justify-between bg-cream-50 px-6 py-10">
      <View>
        <Text className="text-xs font-semibold uppercase tracking-wide text-primary-500">
          01h · Cuenta · Codigo
        </Text>
        <Text className="mt-3 text-3xl font-bold text-primary-900">Ingresa el codigo OTP</Text>
        <Text className="mt-3 text-base text-gray-600">
          Te enviamos un codigo al telefono cargado.
        </Text>

        <TextInput
          value={code}
          onChangeText={setCode}
          keyboardType="number-pad"
          placeholder="123456"
          className="mt-8 rounded-xl border border-gray-300 bg-white px-4 py-3"
        />

        {errorMessage ? <Text className="mt-3 text-sm text-error">{errorMessage}</Text> : null}
      </View>

      <Pressable
        disabled={code.trim().length < 4 || isSubmitting}
        onPress={() => {
          void handleContinue();
        }}
        className="rounded-xl bg-primary-600 px-4 py-3 disabled:opacity-40"
      >
        <Text className="text-center font-semibold text-white">
          {isSubmitting ? 'Validando...' : 'Continuar'}
        </Text>
      </Pressable>
    </View>
  );
}
