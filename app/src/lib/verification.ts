import type {
  DriverBackgroundCheckStartResponse,
  KycWaitlistJoinResponse,
  KycSessionCreateResponse,
  LocalKycStatus,
  MercadoPagoIdentityStartResponse,
  MercadoPagoIdentityStatusResponse,
  VerificationStartResponse,
} from '@car/shared';

import { ApiRequestError, apiRequest } from './api';

export type KycEntryPoint =
  | 'home_banner'
  | 'request_checkout'
  | 'offer_home'
  | 'offer_publish'
  | 'driver_profile'
  | 'didit_capacity';

export type VerificationPurpose = 'identity' | 'driver_license';

export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function getKycEntryPoint(value: string | string[] | undefined): KycEntryPoint {
  const entryPoint = firstParam(value);

  if (
    entryPoint === 'request_checkout' ||
    entryPoint === 'offer_home' ||
    entryPoint === 'offer_publish' ||
    entryPoint === 'driver_profile' ||
    entryPoint === 'didit_capacity'
  ) {
    return entryPoint;
  }

  return 'home_banner';
}

export function getVerificationPurpose(value: string | string[] | undefined): VerificationPurpose {
  return firstParam(value) === 'driver_license' ? 'driver_license' : 'identity';
}

export function getSafeNext(value: string | string[] | undefined): string | null {
  const next = firstParam(value);

  if (!next || !next.startsWith('/') || next.startsWith('//')) {
    return null;
  }

  return next;
}

export function normalizeDni(value: string): string {
  return value.replace(/\D/g, '');
}

export function isValidDni(value: string): boolean {
  return /^\d{7,8}$/.test(normalizeDni(value));
}

export function isDiditCapacityExceededError(error: unknown): boolean {
  return (
    error instanceof ApiRequestError &&
    error.statusCode === 429 &&
    error.code === 'DIDIT_CAPACITY_EXCEEDED'
  );
}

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

export async function startMercadoPagoIdentityValidation(input: {
  userId: string;
  dni: string;
}): Promise<MercadoPagoIdentityStartResponse> {
  return await apiRequest<MercadoPagoIdentityStartResponse>('/verification/mercadopago/start', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function getMercadoPagoIdentityValidationStatus(input: {
  attemptId: string;
}): Promise<MercadoPagoIdentityStatusResponse> {
  return await apiRequest<MercadoPagoIdentityStatusResponse>(
    `/verification/mercadopago/status/${input.attemptId}`,
  );
}

export async function joinKycWaitlist(input: {
  userId: string;
  source?: KycEntryPoint;
}): Promise<KycWaitlistJoinResponse> {
  return await apiRequest<KycWaitlistJoinResponse>('/verification/kyc-waitlist', {
    method: 'POST',
    body: JSON.stringify({
      userId: input.userId,
      source: input.source ?? 'didit_capacity',
      reason: 'didit_monthly_capacity',
    }),
  });
}
