import { useEffect, useMemo, useState } from 'react';
import { Link, useRouter } from 'expo-router';
import { Pressable, Text, TextInput, View } from 'react-native';

import {
  DEFAULT_PHONE_COUNTRY,
  normalizePhoneNumberForCountry,
  type PhoneOtpChannel,
  type SupportedPhoneCountry,
} from '@car/shared';

import { sendPhoneOtp, verifyPhoneOtp } from '../../src/lib/auth';
import { captureAnalyticsEvent } from '../../src/lib/analytics';
import { PhoneInput } from '../../src/components/PhoneInput';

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
      setErrorMessage('Please enter a valid phone number for the selected country');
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
      setErrorMessage(error instanceof Error ? error.message : 'Unable to send OTP right now');
    } finally {
      setIsSending(false);
    }
  };

  const handleVerifyOtp = async (): Promise<void> => {
    setErrorMessage(null);
    setIsVerifying(true);

    const normalizedPhone = normalizePhoneNumberForCountry(phoneNumber, phoneCountry);

    if (!normalizedPhone) {
      setErrorMessage('Please enter a valid phone number for the selected country');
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
      setErrorMessage(error instanceof Error ? error.message : 'Invalid or expired code');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <View className="flex-1 justify-center bg-brand-50 px-6">
      <Text className="mb-2 text-3xl font-bold text-brand-950">Verify your phone</Text>
      <Text className="mb-6 text-sm text-slate-600">
        We use phone verification for rider-driver trust and fraud prevention.
      </Text>

      {errorMessage ? <Text className="mb-3 text-sm text-red-600">{errorMessage}</Text> : null}

      <PhoneInput
        testIDPrefix="phone-verify-phone-input"
        value={phoneNumber}
        onChange={setPhoneNumber}
        country={phoneCountry}
        onCountryChange={setPhoneCountry}
        disabled={isSending || isVerifying}
      />

      <View className="mb-3 flex-row gap-2">
        <Pressable
          testID="phone-verify-sms-option"
          onPress={() => setChannel('sms')}
          className={`flex-1 rounded-xl px-4 py-3 ${
            channel === 'sms' ? 'bg-brand-700' : 'border border-slate-300 bg-white'
          }`}
        >
          <Text
            className={`text-center font-semibold ${channel === 'sms' ? 'text-white' : 'text-slate-900'}`}
          >
            SMS
          </Text>
        </Pressable>

        <Pressable
          testID="phone-verify-whatsapp-option"
          onPress={() => setChannel('whatsapp')}
          className={`flex-1 rounded-xl px-4 py-3 ${
            channel === 'whatsapp' ? 'bg-brand-700' : 'border border-slate-300 bg-white'
          }`}
        >
          <Text
            className={`text-center font-semibold ${channel === 'whatsapp' ? 'text-white' : 'text-slate-900'}`}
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
        className="rounded-xl bg-brand-700 px-4 py-3 disabled:opacity-60"
      >
        <Text className="text-center font-semibold text-white">
          {isSending ? 'Sending code...' : isCodeSent ? 'Send new code' : 'Send code'}
        </Text>
      </Pressable>

      {isCodeSent ? (
        <>
          <Text className="mt-4 text-xs text-slate-500">
            Code sent to {maskedPhone || 'your phone'} via {channel === 'sms' ? 'SMS' : 'WhatsApp'}.
          </Text>

          <TextInput
            testID="phone-verify-code-input"
            keyboardType="number-pad"
            placeholder="123456"
            value={code}
            onChangeText={setCode}
            className="mt-3 rounded-xl border border-slate-300 bg-white px-4 py-3"
          />

          <Pressable
            testID="phone-verify-submit-button"
            onPress={() => {
              void handleVerifyOtp();
            }}
            disabled={isVerifying || code.trim().length < 4}
            className="mt-3 rounded-xl bg-accent px-4 py-3 disabled:opacity-60"
          >
            <Text className="text-center font-semibold text-white">
              {isVerifying ? 'Verifying...' : 'Verify code'}
            </Text>
          </Pressable>

          <Pressable
            testID="phone-verify-resend-button"
            onPress={() => {
              void handleSendOtp();
            }}
            disabled={resendTimer > 0 || isSending}
            className="mt-3"
          >
            <Text className="text-center text-sm text-brand-800">
              {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend code'}
            </Text>
          </Pressable>
        </>
      ) : null}

      <Link href="/(auth)/sign-in" className="mt-5 text-center text-sm text-slate-700">
        Back to sign in
      </Link>
    </View>
  );
}
