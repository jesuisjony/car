import { useEffect, useMemo, useState } from 'react';
import { Link, useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import {
  DEFAULT_PHONE_COUNTRY,
  normalizePhoneNumberForCountry,
  type PhoneOtpChannel,
  type SupportedPhoneCountry,
} from '@car/shared';

import { sendPhoneOtp, verifyPhoneOtp } from '../../src/lib/auth';
import { captureAnalyticsEvent } from '../../src/lib/analytics';
import { PhoneInput } from '../../src/components/PhoneInput';
import { tDynamic } from '../../src/i18n';
import {
  AuthCodeInput,
  AuthErrorMessage,
  AuthScreen,
  AuthTitleBlock,
  PaperAuthHeader,
} from '../../src/components/auth/PaperAuthFlow';

const RESEND_SECONDS = 30;

function maskPhoneNumber(phoneNumber: string): string {
  if (phoneNumber.length < 7) {
    return phoneNumber;
  }

  const start = phoneNumber.slice(0, 4);
  const end = phoneNumber.slice(-2);
  return `${start}${'*'.repeat(Math.max(0, phoneNumber.length - 6))}${end}`;
}

export default function PhoneVerifyScreen(): JSX.Element {
  const router = useRouter();
  // Using tDynamic for this file to avoid deep type instantiation during extraction phase
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneCountry, setPhoneCountry] = useState<SupportedPhoneCountry>(DEFAULT_PHONE_COUNTRY);
  const [code, setCode] = useState('');
  const [channel, setChannel] = useState<PhoneOtpChannel>('sms');
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isCodeSent, setIsCodeSent] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const maskedPhone = useMemo(() => maskPhoneNumber(phoneNumber), [phoneNumber]);

  useEffect(() => {
    if (resendTimer <= 0) {
      return;
    }

    const timeout = setTimeout(() => {
      setResendTimer((value) => Math.max(0, value - 1));
    }, 1000);

    return () => clearTimeout(timeout);
  }, [resendTimer]);

  const handleSendOtp = async (): Promise<void> => {
    setErrorMessage(null);
    setIsSending(true);

    const normalizedPhone = normalizePhoneNumberForCountry(phoneNumber, phoneCountry);

    if (!normalizedPhone) {
      setErrorMessage(tDynamic('auth.phoneInvalidArgentina'));
      setIsSending(false);
      return;
    }

    try {
      await sendPhoneOtp(normalizedPhone, channel, phoneCountry);
      setIsCodeSent(true);
      setResendTimer(RESEND_SECONDS);

      captureAnalyticsEvent('phone otp sent', {
        source: 'phone_verify_screen',
        channel,
      });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : tDynamic('auth.phoneSendError'));
    } finally {
      setIsSending(false);
    }
  };

  const handleVerifyOtp = async (): Promise<void> => {
    setErrorMessage(null);
    setIsVerifying(true);

    const normalizedPhone = normalizePhoneNumberForCountry(phoneNumber, phoneCountry);

    if (!normalizedPhone) {
      setErrorMessage(tDynamic('auth.phoneInvalidArgentina'));
      setIsVerifying(false);
      return;
    }

    try {
      await verifyPhoneOtp(normalizedPhone, code.trim());

      captureAnalyticsEvent('phone otp verified', {
        source: 'phone_verify_screen',
        channel,
      });

      router.replace('/(root)/(tabs)');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : tDynamic('auth.codeInvalidExpired'));
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <AuthScreen
      scroll
      footer={
        <Link
          href="/(auth)/sign-in"
          className="text-center text-sm font-semibold text-gray-700 dark:text-dark-primary"
        >
          {tDynamic('auth.backToSignIn')}
        </Link>
      }
    >
      <PaperAuthHeader
        stepText={tDynamic('auth.phoneVerify')}
        onBackPress={() => {
          router.push('/(auth)/sign-in');
        }}
      />
      <AuthTitleBlock
        title={tDynamic('auth.verifyPhoneTitle')}
        subtitle={tDynamic('auth.phoneTrustSubtitle')}
      />

      {errorMessage ? <AuthErrorMessage>{errorMessage}</AuthErrorMessage> : null}

      <PhoneInput
        testIDPrefix="phone-verify-phone-input"
        value={phoneNumber}
        onChange={setPhoneNumber}
        country={phoneCountry}
        onCountryChange={setPhoneCountry}
        disabled={isSending || isVerifying}
        label={tDynamic('auth.phonePlaceholder')}
      />

      <View className="flex-row gap-2">
        <Pressable
          testID="phone-verify-sms-option"
          onPress={() => setChannel('sms')}
          disabled={isSending || isVerifying}
          className={`flex-1 rounded-xl px-4 py-3 ${
            channel === 'sms'
              ? 'bg-primary-700'
              : 'border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface'
          }`}
        >
          <Text
            className={`text-center font-semibold ${channel === 'sms' ? 'text-white' : 'text-gray-900'}`}
          >
            SMS
          </Text>
        </Pressable>

        <Pressable
          testID="phone-verify-whatsapp-option"
          onPress={() => setChannel('whatsapp')}
          disabled={isSending || isVerifying}
          className={`flex-1 rounded-xl px-4 py-3 ${
            channel === 'whatsapp'
              ? 'bg-primary-700'
              : 'border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface'
          }`}
        >
          <Text
            className={`text-center font-semibold ${channel === 'whatsapp' ? 'text-white' : 'text-gray-900'}`}
          >
            WhatsApp
          </Text>
        </Pressable>
      </View>

      <Pressable
        testID="phone-verify-send-otp-button"
        onPress={() => {
          void handleSendOtp();
        }}
        disabled={isSending || phoneNumber.trim().length < 6}
        className="min-h-[54px] items-center justify-center rounded-2xl bg-primary-700 px-4 py-3 disabled:opacity-40"
      >
        <Text className="text-center font-bold text-white">
          {isSending
            ? tDynamic('auth.sending')
            : isCodeSent
              ? tDynamic('auth.resendCode')
              : tDynamic('auth.sendCode')}
        </Text>
      </Pressable>

      {isCodeSent ? (
        <>
          <Text className="text-xs font-medium text-gray-500 dark:text-dark-tertiary">
            {tDynamic('auth.codeSentToPhone', {
              phone: maskedPhone || tDynamic('auth.yourPhone'),
              channel: channel === 'sms' ? 'SMS' : 'WhatsApp',
            })}
          </Text>

          <AuthCodeInput testID="phone-verify-code-input" value={code} onChangeText={setCode} />

          <Pressable
            testID="phone-verify-submit-button"
            onPress={() => {
              void handleVerifyOtp();
            }}
            disabled={isVerifying || code.trim().length < 4}
            className="min-h-[54px] items-center justify-center rounded-2xl bg-primary-700 px-4 py-3 disabled:opacity-40"
          >
            <Text className="text-center font-bold text-white">
              {isVerifying ? tDynamic('auth.verifying') : tDynamic('auth.verify')}
            </Text>
          </Pressable>

          <Pressable
            testID="phone-verify-resend-button"
            onPress={() => {
              void handleSendOtp();
            }}
            disabled={resendTimer > 0 || isSending}
            className="py-1"
          >
            <Text className="text-center text-sm font-semibold text-gray-700 dark:text-dark-primary">
              {resendTimer > 0
                ? tDynamic('auth.resendIn', { seconds: resendTimer })
                : tDynamic('auth.resendCode')}
            </Text>
          </Pressable>
        </>
      ) : null}
    </AuthScreen>
  );
}
