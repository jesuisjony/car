import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DEFAULT_PHONE_COUNTRY, type SupportedPhoneCountry } from '@car/shared';

import { PhoneInput } from '../../src/components/PhoneInput';
import {
  AuthButton,
  AuthErrorMessage,
  AuthProgressBar,
  AuthScreen,
  AuthTitleBlock,
  PaperAuthHeader,
  authColors,
} from '../../src/components/auth/PaperAuthFlow';
import { sendPhoneOtp } from '../../src/lib/auth';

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
        setErrorMessage(error instanceof Error ? error.message : 'No pudimos enviar el código');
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
    <AuthScreen
      footer={
        <AuthButton
          disabled={phoneNumber.trim().length < 6 || isSubmitting}
          onPress={() => {
            void handleContinue();
          }}
        >
          {isSubmitting ? 'Enviando código...' : 'Enviar código'}
        </AuthButton>
      }
    >
      <PaperAuthHeader stepText="Paso 3 de 5" onBackPress={() => router.back()} />
      <AuthProgressBar step={3} total={5} />

      <View style={{ gap: 24 }}>
        <AuthTitleBlock
          compact
          title="¿Cuál es tu teléfono?"
          subtitle="Te mandamos un código para verificar que sos vos."
        />

        <View style={styles.phoneInputShell}>
          <PhoneInput
            value={phoneNumber}
            onChange={setPhoneNumber}
            country={phoneCountry}
            onCountryChange={setPhoneCountry}
          />
        </View>

        {errorMessage ? <AuthErrorMessage>{errorMessage}</AuthErrorMessage> : null}
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  phoneInputShell: {
    minHeight: 60,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: authColors.action,
    borderRadius: 16,
    backgroundColor: authColors.surface,
  },
});
