import * as WebBrowser from 'expo-web-browser';

import {
  DEFAULT_PHONE_COUNTRY,
  type AuthProvider,
  type PhoneOtpChannel,
  type SignInInput,
  type SignUpInput,
  type SupportedPhoneCountry,
} from '@car/shared';

import { apiRequest } from './api';

type LoginResponse = {
  user: {
    id: string;
    email: string;
    fullName?: string;
    phoneNumber?: string;
    phoneNumberVerified?: boolean;
    verificationStatus?: string;
  };
  session: {
    id: string;
  };
};

type ProviderStartResponse = {
  provider: string;
  authorizationUrl: string;
};

function getClientCallbackUrl(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/sign-in`;
  }

  return 'car://auth-callback';
}

export async function signInWithEmail(input: SignInInput): Promise<LoginResponse> {
  return await apiRequest<LoginResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function signUpWithEmail(input: SignUpInput): Promise<LoginResponse> {
  return await apiRequest<LoginResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function startSocialSignIn(
  provider: Extract<AuthProvider, 'google' | 'apple' | 'telegram'>,
): Promise<void> {
  const callbackUrl = encodeURIComponent(getClientCallbackUrl());
  const response = await apiRequest<ProviderStartResponse>(
    `/auth/${provider}?callbackUrl=${callbackUrl}`,
    {
      method: 'GET',
    },
  );

  await WebBrowser.openBrowserAsync(response.authorizationUrl);
}

export async function sendPhoneOtp(
  phoneNumber: string,
  channel: PhoneOtpChannel,
  phoneCountry: SupportedPhoneCountry = DEFAULT_PHONE_COUNTRY,
): Promise<void> {
  await apiRequest('/auth/phone/send-otp', {
    method: 'POST',
    body: JSON.stringify({
      phoneNumber,
      phoneCountry,
      channel,
    }),
  });
}

export async function verifyPhoneOtp(phoneNumber: string, code: string): Promise<void> {
  await apiRequest('/auth/phone/verify', {
    method: 'POST',
    body: JSON.stringify({
      phoneNumber,
      code,
    }),
  });
}
