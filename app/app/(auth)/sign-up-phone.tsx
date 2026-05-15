import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DEFAULT_PHONE_COUNTRY, type SupportedPhoneCountry } from '@car/shared';

import { AuthHeader, AuthProgressBar } from '../../src/components/auth';
import { PhoneInput } from '../../src/components/PhoneInput';
import { sendPhoneOtp } from '../../src/lib/auth';

export default function SignUpPhoneScreen(): JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{ fullName?: string; email?: string; mode?: string }>();
  const insets = useSafeAreaInsets();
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
    <View
      className="flex-1 bg-cream-50 px-6"
      style={{ paddingTop: insets.top + 18, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <AuthHeader stepText="Paso 3 de 5" onBackPress={() => router.back()} />
        <AuthProgressBar step={3} total={5} />

        <View style={{ gap: 8, marginTop: 24 }}>
          <Text
            className="text-[34px] font-black text-primary-600"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 40,
            }}
          >
            ¿Cuál es tu teléfono?
          </Text>
          <Text
            className="text-[15px] font-semibold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-SemiBold', lineHeight: 22 }}
          >
            Te mandamos un código para verificar que sos vos.
          </Text>
        </View>

        <View className="mt-4 rounded-xl border border-primary-600 bg-white px-4">
          <PhoneInput
            value={phoneNumber}
            onChange={setPhoneNumber}
            country={phoneCountry}
            onCountryChange={setPhoneCountry}
          />
        </View>

        {errorMessage ? <Text className="text-sm text-error">{errorMessage}</Text> : null}
      </View>

      <View className="flex-1" />

      <Pressable
        disabled={phoneNumber.trim().length < 6 || isSubmitting}
        onPress={() => {
          void handleContinue();
        }}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600 disabled:opacity-40"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          {isSubmitting ? 'Enviando código...' : 'Enviar código'}
        </Text>
      </Pressable>
    </View>
  );
}
