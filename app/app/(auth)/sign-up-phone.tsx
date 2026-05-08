import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { DEFAULT_PHONE_COUNTRY, type SupportedPhoneCountry } from '@car/shared';

import { sendPhoneOtp } from '../../src/lib/auth';
import { PhoneInput } from '../../src/components/PhoneInput';

export default function SignUpPhoneScreen(): JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{ fullName?: string; email?: string; mode?: string }>();
  const [phoneCountry, setPhoneCountry] = useState<SupportedPhoneCountry>(DEFAULT_PHONE_COUNTRY);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleContinue = async (): Promise<void> => {
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await sendPhoneOtp(phoneNumber, 'sms', phoneCountry);
    } catch (error) {
      if (!__DEV__) {
        setErrorMessage(error instanceof Error ? error.message : 'No pudimos enviar el codigo');
        setIsSubmitting(false);
        return;
      }
    }

    setIsSubmitting(false);
    router.push({
      pathname: '/(auth)/sign-up-code',
      params: {
        fullName: params.fullName,
        email: params.email,
        mode: params.mode,
        phoneCountry,
        phoneNumber,
      },
    });
  };

  return (
    <View className="flex-1 justify-between bg-cream-50 px-6 py-10">
      <View>
        <Text className="text-xs font-semibold uppercase tracking-wide text-primary-500">
          01g · Cuenta · Telefono
        </Text>
        <Text className="mt-3 text-3xl font-bold text-primary-900">Agrega tu telefono</Text>
        <Text className="mt-3 text-base text-gray-600">
          Te mandamos un OTP para validar la cuenta.
        </Text>

        <View className="mt-8">
          <PhoneInput
            value={phoneNumber}
            onChange={setPhoneNumber}
            country={phoneCountry}
            onCountryChange={setPhoneCountry}
          />
        </View>

        {errorMessage ? <Text className="mt-3 text-sm text-error">{errorMessage}</Text> : null}
      </View>

      <Pressable
        disabled={phoneNumber.trim().length < 6 || isSubmitting}
        onPress={() => {
          void handleContinue();
        }}
        className="rounded-xl bg-primary-600 px-4 py-3 disabled:opacity-40"
      >
        <Text className="text-center font-semibold text-white">
          {isSubmitting ? 'Enviando codigo...' : 'Continuar'}
        </Text>
      </Pressable>
    </View>
  );
}
