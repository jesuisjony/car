import type { DiditSdkLaunchResult } from './diditSdk';
import { startDiditVerification } from './diditSdk';
import {
  createDiditKycSession,
  startDiditDriverBackgroundCheckSession,
  startDiditVerificationSession,
} from './verification';
import { useFlowProgressStore } from '../store/flowProgress';

const IDENTITY_CONSENT_VERSION = 'identity-onboarding-2026-05';
const DRIVER_LICENSE_CONSENT_VERSION = 'driver-license-onboarding-2026-05';
const DRIVER_BACKGROUND_CHECK_CONSENT_VERSION = 'driver-background-check-2026-05';

export function isIdentityVerified(status: string | null | undefined): boolean {
  return (
    status === 'dni_verified' ||
    status === 'identity_verified' ||
    status === 'driver_license_verified'
  );
}

export function isIdentityInReview(status: string | null | undefined): boolean {
  return status === 'in_review';
}

export async function resumeDiditIdentityVerification(input: {
  sessionToken?: string | null;
  verificationUrl: string;
}): Promise<DiditSdkLaunchResult> {
  return await startDiditVerification({
    sessionToken: input.sessionToken ?? '',
    verificationUrl: input.verificationUrl,
    languageCode: 'es',
  });
}

export async function triggerDiditIdentityVerification(
  userId: string,
): Promise<DiditSdkLaunchResult> {
  const session = await createDiditKycSession({
    userId,
    consentVersion: IDENTITY_CONSENT_VERSION,
    language: 'es',
  });

  const result = await startDiditVerification({
    sessionToken: session.sessionToken,
    verificationUrl: session.verificationUrl,
    languageCode: 'es',
  });

  const setDiditIncomplete = useFlowProgressStore.getState().setDiditIncomplete;

  if (result.type === 'completed') {
    setDiditIncomplete(userId, false);
    return result;
  }

  if (result.type === 'cancelled' || result.type === 'failed') {
    setDiditIncomplete(userId, true);
  }

  return result;
}

export async function triggerDiditDriverLicenseVerification(
  userId: string,
): Promise<DiditSdkLaunchResult> {
  const session = await startDiditVerificationSession({
    userId,
    consentVersion: DRIVER_LICENSE_CONSENT_VERSION,
    hasArgentineDriversLicense: true,
    language: 'es',
  });

  const result = await startDiditVerification({
    sessionToken: session.sessionToken,
    verificationUrl: session.verificationUrl,
    languageCode: 'es',
  });

  const setDiditIncomplete = useFlowProgressStore.getState().setDiditIncomplete;

  if (result.type === 'completed') {
    setDiditIncomplete(userId, false);
    return result;
  }

  if (result.type === 'cancelled' || result.type === 'failed') {
    setDiditIncomplete(userId, true);
  }

  return result;
}

export async function triggerDiditDriverBackgroundCheckVerification(
  userId: string,
): Promise<DiditSdkLaunchResult> {
  const session = await startDiditDriverBackgroundCheckSession({
    userId,
    consentVersion: DRIVER_BACKGROUND_CHECK_CONSENT_VERSION,
    language: 'es',
  });

  const result = await startDiditVerification({
    sessionToken: session.sessionToken,
    verificationUrl: session.verificationUrl,
    languageCode: 'es',
  });

  const setDiditIncomplete = useFlowProgressStore.getState().setDiditIncomplete;

  if (result.type === 'completed') {
    setDiditIncomplete(userId, false);
    return result;
  }

  if (result.type === 'cancelled' || result.type === 'failed') {
    setDiditIncomplete(userId, true);
  }

  return result;
}
