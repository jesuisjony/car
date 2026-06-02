import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { DEFAULT_PHONE_COUNTRY, type SupportedPhoneCountry } from '@car/shared';

import { PhoneInput } from '../../src/components/PhoneInput';
import {
  AuthButton,
  AuthErrorMessage,
  AuthProgressBar,
  AuthScreen,
  AuthTitleBlock,
  PaperAuthHeader,
} from '../../src/components/auth/PaperAuthFlow';
import { sendPhoneOtp } from '../../src/lib/auth';
import { getAuthEntryIntent, getAuthRedirectParam } from '../../src/lib/authRedirect';
import { tDynamic } from '../../src/i18n';

export default function SignUpPhoneScreen(): JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{
    fullName?: string;
    email?: string;
    emailVerificationToken?: string;
    intent?: string;
    mode?: string;
    next?: string;
  }>();
  const intent = getAuthEntryIntent(params.intent);
  const next = getAuthRedirectParam(params.next);
  const isSocialFlow = params.mode === 'social';
  const isProfilePhoneUpdate = params.mode === 'profile-phone';
  const currentStep = isSocialFlow ? 3 : 4;
  const totalSteps = isSocialFlow ? 5 : 6;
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
        setErrorMessage(error instanceof Error ? error.message : tDynamic('auth.phoneSendError'));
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
        emailVerificationToken: params.emailVerificationToken,
        intent,
        mode: params.mode,
        next,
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
          {isSubmitting ? tDynamic('auth.sending') : tDynamic('auth.sendCode')}
        </AuthButton>
      }
    >
      <PaperAuthHeader
        stepText={
          isProfilePhoneUpdate
            ? tDynamic('auth.phone')
            : tDynamic('auth.stepOf', { step: currentStep, total: totalSteps })
        }
        onBackPress={() => router.back()}
      />
      {isProfilePhoneUpdate ? null : <AuthProgressBar step={currentStep} total={totalSteps} />}

      <View style={{ gap: 24 }}>
        <AuthTitleBlock
          compact
          title={
            isProfilePhoneUpdate
              ? tDynamic('auth.newPhoneQuestion')
              : tDynamic('auth.phoneQuestion')
          }
          subtitle={
            isProfilePhoneUpdate
              ? tDynamic('auth.confirmChangeCodeSubtitle')
              : intent === 'verification'
                ? tDynamic('auth.phoneVerificationBeforeIdentitySubtitle')
                : tDynamic('auth.phoneOwnershipSubtitle')
          }
        />

        <PhoneInput
          value={phoneNumber}
          onChange={setPhoneNumber}
          country={phoneCountry}
          onCountryChange={setPhoneCountry}
          label=""
          variant="authCard"
        />

        {errorMessage ? <AuthErrorMessage>{errorMessage}</AuthErrorMessage> : null}
      </View>
    </AuthScreen>
  );
}
