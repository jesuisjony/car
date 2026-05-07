import type {
  KycSessionCreateResponse,
  LocalKycStatus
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
      language: input.language
    })
  });
}

export async function getDiditKycStatus(userId: string): Promise<{
  userId: string;
  localStatus: LocalKycStatus;
  providerStatus: string | null;
  verificationUrl: string | null;
  updatedAt: string | null;
}> {
  return await apiRequest(`/verification/kyc/status/${userId}`);
}
