import type { DiditSdkLaunchResult } from './diditSdk';
import { startDiditVerification } from './diditSdk';
import { createDiditKycSession } from './verification';
import { useFlowProgressStore } from '../store/flowProgress';

const IDENTITY_CONSENT_VERSION = 'identity-onboarding-2026-05';

export function isIdentityVerified(status: string | null | undefined): boolean {
  return (
    status === 'dni_verified' ||
    status === 'identity_verified' ||
    status === 'driver_license_verified'
  );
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
