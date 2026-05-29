import { z } from 'zod';

export const diditSessionStatusSchema = z.enum([
  'Not Started',
  'In Progress',
  'Approved',
  'Declined',
  'In Review',
  'Awaiting User',
  'Resubmitted',
  'Expired',
  'Abandoned',
  'Kyc Expired',
]);

export const localKycStatusSchema = z.enum([
  'unverified',
  'dni_pending',
  'dni_verified',
  'rejected',
  'in_review',
  'expired',
  'abandoned',
  'resubmitted',
]);

export const verificationLevelSchema = z.enum([
  'unverified',
  'identity_verified',
  'driver_license_verified',
]);

export const verificationPurposeSchema = z.enum([
  'onboarding_identity',
  'onboarding_driver_license',
  'driver_background_check',
  'driver_upgrade',
]);

export const verificationOutcomeStatusSchema = z.enum([
  'pending',
  'approved',
  'rejected',
  'requires_review',
  'expired',
]);

export const mercadoPagoOAuthEnvironmentSchema = z.enum(['sandbox', 'production']);

export const mercadoPagoIdentityValidationResultSchema = z.enum([
  'matched',
  'insufficient_data',
  'mismatch',
  'provider_error',
  'persistence_error',
  'state_mismatch',
]);

export const mercadoPagoIdentityStartRequestSchema = z.object({
  userId: z.string().uuid(),
  dni: z
    .string()
    .trim()
    .min(7)
    .max(16)
    .regex(/^[\d.\s-]+$/),
});

export const mercadoPagoIdentityStartResponseSchema = z.object({
  provider: z.literal('mercado_pago'),
  providerEnvironment: mercadoPagoOAuthEnvironmentSchema,
  attemptId: z.string().uuid(),
  authorizationUrl: z.string().url(),
});

export const mercadoPagoIdentityStatusResponseSchema = z.object({
  provider: z.literal('mercado_pago'),
  providerEnvironment: mercadoPagoOAuthEnvironmentSchema,
  attemptId: z.string().uuid(),
  status: z.enum(['pending', 'approved', 'failed']),
  result: mercadoPagoIdentityValidationResultSchema.nullable(),
  canFallbackToDidit: z.boolean(),
});

export const kycWaitlistJoinRequestSchema = z.object({
  userId: z.string().uuid(),
  source: z
    .enum([
      'home_banner',
      'request_checkout',
      'offer_home',
      'offer_publish',
      'driver_profile',
      'didit_capacity',
    ])
    .default('didit_capacity'),
  reason: z.enum(['didit_monthly_capacity']).default('didit_monthly_capacity'),
});

export const kycWaitlistJoinResponseSchema = z.object({
  ok: z.literal(true),
  waitlistId: z.string().uuid(),
  status: z.enum(['joined', 'already_joined']),
});

export const driverDocumentStatusSchema = z.enum([
  'pending',
  'approved',
  'rejected',
  'requires_review',
  'expired',
]);

export const canDriveReasonCodeSchema = z.enum([
  'OK',
  'IDENTITY_VERIFICATION_REQUIRED',
  'USER_NOT_FOUND',
]);

export const diditSessionCreateInputSchema = z.object({
  userId: z.string().min(1),
  callbackUrl: z.string().url(),
  language: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
  contactDetails: z
    .object({
      email: z.string().email().optional(),
      phone: z.string().optional(),
      emailLang: z.string().optional(),
      sendNotificationEmails: z.boolean().optional(),
    })
    .optional(),
  expectedDetails: z
    .object({
      firstName: z.string().optional(),
      lastName: z.string().optional(),
      dateOfBirth: z.string().optional(),
      identificationNumber: z.string().optional(),
      expectedDocumentTypes: z.array(z.enum(['P', 'ID', 'DL', 'RP', 'HIC'])).optional(),
    })
    .optional(),
});

export const diditSessionCreateResponseSchema = z.object({
  sessionId: z.string().uuid(),
  sessionToken: z.string().min(1),
  sessionNumber: z.number().int().nonnegative().optional(),
  status: diditSessionStatusSchema,
  workflowId: z.string().min(1),
  vendorData: z.string().min(1).optional(),
  verificationUrl: z.string().url(),
});

export const kycSessionCreateRequestSchema = z.object({
  userId: z.string().uuid(),
  consentAccepted: z.literal(true),
  consentVersion: z.string().min(1),
  callbackUrl: z.string().url().optional(),
  language: z.string().optional(),
});

export const kycSessionCreateResponseSchema = z.object({
  provider: z.literal('didit'),
  sessionId: z.string().uuid(),
  sessionToken: z.string().min(1),
  verificationUrl: z.string().url(),
  providerStatus: diditSessionStatusSchema,
  localStatus: localKycStatusSchema,
});

export const diditWebhookPayloadSchema = z
  .object({
    session_id: z.string().uuid(),
    status: diditSessionStatusSchema,
    webhook_type: z.string().min(1),
    timestamp: z.number().int().optional(),
    vendor_data: z.string().optional(),
    workflow_id: z.string().optional(),
    metadata: z.record(z.unknown()).optional(),
    decision: z.record(z.unknown()).optional(),
  })
  .passthrough();

export const verificationStartRequestSchema = z.object({
  userId: z.string().uuid(),
  consentAccepted: z.literal(true),
  consentVersion: z.string().min(1),
  hasArgentineDriversLicense: z.boolean(),
  identityDocumentPreference: z.enum(['dni_selfie', 'passport']).optional(),
  callbackUrl: z.string().url().optional(),
  language: z.string().optional(),
});

export const verificationStartResponseSchema = z.object({
  provider: z.literal('didit'),
  verificationId: z.string().uuid(),
  sessionId: z.string().uuid(),
  sessionToken: z.string().min(1),
  verificationUrl: z.string().url(),
  providerStatus: diditSessionStatusSchema,
  localStatus: localKycStatusSchema,
  level: verificationLevelSchema,
  purpose: verificationPurposeSchema,
  canDrive: z.boolean(),
});

export const driverBackgroundCheckStartRequestSchema = z.object({
  userId: z.string().uuid(),
  consentAccepted: z.literal(true),
  consentVersion: z.string().min(1),
  callbackUrl: z.string().url().optional(),
  language: z.string().optional(),
});

export const driverBackgroundCheckStartResponseSchema = z.object({
  provider: z.literal('didit'),
  verificationId: z.string().uuid(),
  sessionId: z.string().uuid(),
  sessionToken: z.string().min(1),
  verificationUrl: z.string().url(),
  providerStatus: diditSessionStatusSchema,
  localStatus: localKycStatusSchema,
  purpose: z.literal('driver_background_check'),
});

export const manualDriverLicenseSubmissionSchema = z.object({
  userId: z.string().uuid(),
  issuingCountry: z.string().length(2),
  licenseNumber: z.string().min(1),
  licenseCategory: z.string().min(1).max(32).optional(),
  expiresAt: z.string().datetime().optional(),
  frontEvidenceUrl: z.string().url(),
  backEvidenceUrl: z.string().url().optional(),
  selfieEvidenceUrl: z.string().url().optional(),
  notes: z.string().max(500).optional(),
});

export const manualDriverLicenseSubmissionResponseSchema = z.object({
  verificationId: z.string().uuid(),
  documentId: z.string().uuid(),
  status: driverDocumentStatusSchema,
  canDrive: z.boolean(),
  requiresReview: z.boolean(),
  level: verificationLevelSchema,
});

export const canDriveResponseSchema = z.object({
  userId: z.string().uuid(),
  canDrive: z.boolean(),
  level: verificationLevelSchema,
  reasonCode: canDriveReasonCodeSchema,
  requiredAction: z.string().nullable(),
});

export type DiditSessionStatus = z.infer<typeof diditSessionStatusSchema>;
export type LocalKycStatus = z.infer<typeof localKycStatusSchema>;
export type VerificationLevel = z.infer<typeof verificationLevelSchema>;
export type VerificationPurpose = z.infer<typeof verificationPurposeSchema>;
export type VerificationOutcomeStatus = z.infer<typeof verificationOutcomeStatusSchema>;
export type MercadoPagoOAuthEnvironment = z.infer<typeof mercadoPagoOAuthEnvironmentSchema>;
export type MercadoPagoIdentityValidationResult = z.infer<
  typeof mercadoPagoIdentityValidationResultSchema
>;
export type MercadoPagoIdentityStartRequest = z.infer<typeof mercadoPagoIdentityStartRequestSchema>;
export type MercadoPagoIdentityStartResponse = z.infer<
  typeof mercadoPagoIdentityStartResponseSchema
>;
export type MercadoPagoIdentityStatusResponse = z.infer<
  typeof mercadoPagoIdentityStatusResponseSchema
>;
export type KycWaitlistJoinRequest = z.infer<typeof kycWaitlistJoinRequestSchema>;
export type KycWaitlistJoinResponse = z.infer<typeof kycWaitlistJoinResponseSchema>;
export type DriverDocumentStatus = z.infer<typeof driverDocumentStatusSchema>;
export type CanDriveReasonCode = z.infer<typeof canDriveReasonCodeSchema>;
export type DiditSessionCreateInput = z.infer<typeof diditSessionCreateInputSchema>;
export type DiditSessionCreateResponse = z.infer<typeof diditSessionCreateResponseSchema>;
export type KycSessionCreateRequest = z.infer<typeof kycSessionCreateRequestSchema>;
export type KycSessionCreateResponse = z.infer<typeof kycSessionCreateResponseSchema>;
export type DiditWebhookPayload = z.infer<typeof diditWebhookPayloadSchema>;
export type VerificationStartRequest = z.infer<typeof verificationStartRequestSchema>;
export type VerificationStartResponse = z.infer<typeof verificationStartResponseSchema>;
export type DriverBackgroundCheckStartRequest = z.infer<
  typeof driverBackgroundCheckStartRequestSchema
>;
export type DriverBackgroundCheckStartResponse = z.infer<
  typeof driverBackgroundCheckStartResponseSchema
>;
export type ManualDriverLicenseSubmission = z.infer<typeof manualDriverLicenseSubmissionSchema>;
export type ManualDriverLicenseSubmissionResponse = z.infer<
  typeof manualDriverLicenseSubmissionResponseSchema
>;
export type CanDriveResponse = z.infer<typeof canDriveResponseSchema>;
