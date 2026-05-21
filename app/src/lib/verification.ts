import type {
  DriverBackgroundCheckStartResponse,
  KycSessionCreateResponse,
  LocalKycStatus,
  VerificationStartResponse,
} from '@car/shared';

import { apiRequest } from './api';

export async function createDiditKycSession(input: {
  userId: string;
  consentVersion: string;
  callbackUrl?: string;
  language?: string;
}): Promise<KycSessionCreateResponse> {
  return await apiRequest<KycSessionCreateResponse>('/verification/kyc/sessions', {
    method: 'POST',
    body: JSON.stringify({
      userId: input.userId,
      consentAccepted: true,
      consentVersion: input.consentVersion,
      callbackUrl: input.callbackUrl,
      language: input.language,
    }),
  });
}

export async function startDiditVerificationSession(input: {
  userId: string;
  consentVersion: string;
  hasArgentineDriversLicense: boolean;
  callbackUrl?: string;
  language?: string;
}): Promise<VerificationStartResponse> {
  return await apiRequest<VerificationStartResponse>('/verification/start', {
    method: 'POST',
    body: JSON.stringify({
      userId: input.userId,
      consentAccepted: true,
      consentVersion: input.consentVersion,
      hasArgentineDriversLicense: input.hasArgentineDriversLicense,
      callbackUrl: input.callbackUrl,
      language: input.language,
    }),
  });
}

export async function startDiditDriverBackgroundCheckSession(input: {
  userId: string;
  consentVersion: string;
  callbackUrl?: string;
  language?: string;
}): Promise<DriverBackgroundCheckStartResponse> {
  return await apiRequest<DriverBackgroundCheckStartResponse>(
    '/verification/driver-background/start',
    {
      method: 'POST',
      body: JSON.stringify({
        userId: input.userId,
        consentAccepted: true,
        consentVersion: input.consentVersion,
        callbackUrl: input.callbackUrl,
        language: input.language,
      }),
    },
  );
}

export async function getDiditKycStatus(userId: string): Promise<{
  userId: string;
  localStatus: LocalKycStatus;
  providerStatus: string | null;
  sessionToken: string | null;
  verificationUrl: string | null;
  updatedAt: string | null;
}> {
  return await apiRequest(`/verification/kyc/status/${userId}`);
}
