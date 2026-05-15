export type VerificationKind = 'dni' | 'selfie' | 'vehicle' | 'plate' | 'driver_license';

export type ManualVerificationRequest = {
  userId: string;
  kind: VerificationKind;
  evidenceUrl: string;
};

export function queueManualVerification(request: ManualVerificationRequest): {
  queued: true;
  reviewId: string;
} {
  return {
    queued: true,
    reviewId: `review_${request.kind}_${Date.now()}`,
  };
}
