import { and, count, desc, eq, gte, isNull } from 'drizzle-orm';

import {
  createDiditSession,
  buildMercadoPagoAuthorizationUrl,
  createMercadoPagoOAuthState,
  createMercadoPagoPkceChallenge,
  createMercadoPagoPkceVerifier,
  exchangeMercadoPagoAuthorizationCode,
  extractArgentineDniForComparison,
  extractDiditLicenseDecision,
  fetchMercadoPagoIdentityProfile,
  hashMercadoPagoDni,
  hashMercadoPagoProviderUserId,
  isValidArgentineDni,
  isArgentineDriverLicenseDecision,
  validateMercadoPagoIdentity,
  retrieveDiditSessionDecision,
  resolveDiditWorkflowId,
  validateManualDriverLicenseSubmission,
  verifyDiditWebhookSignature,
  type CreateDiditSessionResult,
  type MercadoPagoIdentityValidation,
  type VerifyDiditWebhookSignatureInput,
} from '@car/integrations';
import {
  canDriveResponseSchema,
  driverBackgroundCheckStartRequestSchema,
  diditWebhookPayloadSchema,
  kycWaitlistJoinRequestSchema,
  kycSessionCreateRequestSchema,
  manualDriverLicenseSubmissionSchema,
  mercadoPagoIdentityStartRequestSchema,
  verificationStartRequestSchema,
  type CanDriveResponse,
  type DiditSessionStatus,
  type DriverBackgroundCheckStartRequest,
  type DriverBackgroundCheckStartResponse,
  type DriverDocumentStatus,
  type ManualDriverLicenseSubmission,
  type KycSessionCreateRequest,
  type KycWaitlistJoinRequest,
  type KycWaitlistJoinResponse,
  type LocalKycStatus,
  type MercadoPagoIdentityValidationResult,
  type MercadoPagoIdentityStartRequest,
  type MercadoPagoIdentityStartResponse,
  type MercadoPagoIdentityStatusResponse,
  type VerificationLevel,
  type VerificationOutcomeStatus,
  type VerificationPurpose,
  type VerificationStartRequest,
  type VerificationStartResponse,
} from '@car/shared';

import { env } from '../../config/env';
import { db } from '../../lib/db';
import {
  driverDocuments,
  kycWaitlistEntries,
  manualVerifications,
  mercadoPagoIdentityAttempts,
  userVerifications,
  users,
  verificationEvents,
  verificationSessions,
} from '../../db/schema';

const MERCADO_PAGO_VALIDATION_RESULTS = new Set<MercadoPagoIdentityValidationResult>([
  'matched',
  'insufficient_data',
  'mismatch',
  'provider_error',
  'persistence_error',
  'state_mismatch',
]);
const MERCADO_PAGO_ATTEMPT_TTL_MS = 10 * 60 * 1000;
const UNKNOWN_MERCADO_PAGO_ATTEMPT_ID = '00000000-0000-0000-0000-000000000000';

function normalizeMercadoPagoResult(
  value: string | null,
): MercadoPagoIdentityValidationResult | null {
  if (!value) {
    return null;
  }

  return MERCADO_PAGO_VALIDATION_RESULTS.has(value as MercadoPagoIdentityValidationResult)
    ? (value as MercadoPagoIdentityValidationResult)
    : null;
}

function normalizeMercadoPagoMatchScoreBucket(
  value: string | null,
): MercadoPagoIdentityValidation['matchScoreBucket'] | null {
  if (value === 'none' || value === 'low' || value === 'medium' || value === 'high') {
    return value;
  }

  return null;
}

function normalizeMercadoPagoStatus(value: string): 'pending' | 'approved' | 'failed' {
  if (value === 'approved' || value === 'pending') {
    return value;
  }

  return 'failed';
}

function normalizeMercadoPagoEnvironment(value: string): 'sandbox' | 'production' {
  return value === 'production' ? 'production' : 'sandbox';
}

type MercadoPagoIdentityGrantWriter = Pick<typeof db, 'insert' | 'select' | 'update'>;

async function persistMercadoPagoIdentityGrant(
  writer: MercadoPagoIdentityGrantWriter,
  input: {
    userId: string;
    attemptId: string;
    providerEnvironment: 'sandbox' | 'production';
    matchScoreBucket: MercadoPagoIdentityValidation['matchScoreBucket'] | null;
    completedAt: Date;
  },
): Promise<void> {
  const userRows = await writer
    .select({ verificationLevel: users.verificationLevel })
    .from(users)
    .where(eq(users.id, input.userId))
    .limit(1);
  const currentLevel = userRows[0]?.verificationLevel ?? 'unverified';
  const mergedLevel = maxVerificationLevel(currentLevel, 'identity_verified');

  const existingVerification = await writer
    .select({ id: userVerifications.id })
    .from(userVerifications)
    .where(
      and(
        eq(userVerifications.userId, input.userId),
        eq(userVerifications.provider, 'mercado_pago'),
        eq(userVerifications.purpose, 'onboarding_identity'),
        eq(userVerifications.status, 'approved'),
      ),
    )
    .limit(1);

  if (!existingVerification[0]) {
    await writer
      .insert(userVerifications)
      .values({
        userId: input.userId,
        provider: 'mercado_pago',
        purpose: 'onboarding_identity',
        targetLevel: 'identity_verified',
        achievedLevel: 'identity_verified',
        status: 'approved',
        countryCode: 'AR',
        metadata: {
          mercadoPagoAttemptId: input.attemptId,
          providerEnvironment: input.providerEnvironment,
          matchScoreBucket: input.matchScoreBucket,
        },
        reviewedAt: input.completedAt,
        updatedAt: input.completedAt,
      })
      .onConflictDoNothing();
  }

  await writer
    .update(users)
    .set({
      verificationStatus: 'dni_verified',
      verificationLevel: mergedLevel,
      countryCode: 'AR',
      updatedAt: input.completedAt,
    })
    .where(eq(users.id, input.userId));
}

function mapDiditStatusToLocalStatus(status: DiditSessionStatus): LocalKycStatus {
  if (status === 'Approved') {
    return 'dni_verified';
  }

  if (status === 'Declined') {
    return 'rejected';
  }

  if (status === 'In Review') {
    return 'in_review';
  }

  if (status === 'Resubmitted') {
    return 'resubmitted';
  }

  if (status === 'Abandoned') {
    return 'abandoned';
  }

  if (status === 'Expired' || status === 'Kyc Expired') {
    return 'expired';
  }

  if (status === 'Not Started' || status === 'In Progress' || status === 'Awaiting User') {
    return 'dni_pending';
  }

  return 'unverified';
}

function normalizeStoredLocalStatus(status: string): LocalKycStatus {
  if (
    status === 'unverified' ||
    status === 'dni_pending' ||
    status === 'dni_verified' ||
    status === 'rejected' ||
    status === 'in_review' ||
    status === 'expired' ||
    status === 'abandoned' ||
    status === 'resubmitted'
  ) {
    return status;
  }

  return 'unverified';
}

function mapDiditStatusToOutcome(status: DiditSessionStatus): VerificationOutcomeStatus {
  if (status === 'Approved') {
    return 'approved';
  }

  if (status === 'Declined') {
    return 'rejected';
  }

  if (status === 'In Review') {
    return 'requires_review';
  }

  if (status === 'Kyc Expired' || status === 'Expired') {
    return 'expired';
  }

  return 'pending';
}

function mapVerificationLevelToLegacyStatus(level: VerificationLevel): LocalKycStatus {
  if (level === 'driver_license_verified' || level === 'identity_verified') {
    return 'dni_verified';
  }

  return 'unverified';
}

function toVerificationPurpose(hasArgentineDriversLicense: boolean): VerificationPurpose {
  return hasArgentineDriversLicense ? 'onboarding_driver_license' : 'onboarding_identity';
}

function purposeTargetLevel(purpose: VerificationPurpose): VerificationLevel {
  if (purpose === 'onboarding_driver_license' || purpose === 'driver_upgrade') {
    return 'driver_license_verified';
  }

  return 'identity_verified';
}

function getLevelRank(level: VerificationLevel): number {
  if (level === 'driver_license_verified') {
    return 3;
  }

  if (level === 'identity_verified') {
    return 2;
  }

  return 1;
}

function maxVerificationLevel(a: VerificationLevel, b: VerificationLevel): VerificationLevel {
  return getLevelRank(a) >= getLevelRank(b) ? a : b;
}

function canDriveFromLevel(level: VerificationLevel): boolean {
  return level === 'driver_license_verified';
}

function normalizePurpose(value: unknown): VerificationPurpose {
  if (value === 'onboarding_identity') {
    return value;
  }

  if (value === 'onboarding_driver_license') {
    return value;
  }

  if (value === 'driver_background_check') {
    return value;
  }

  if (value === 'driver_upgrade') {
    return value;
  }

  return 'onboarding_identity';
}

function resolveWorkflowId(hasArgentineDriversLicense: boolean): string {
  return resolveDiditWorkflowId({
    flow: hasArgentineDriversLicense ? 'driver_license' : 'identity',
    defaultWorkflowId: env.DIDIT_WORKFLOW_ID,
    identityWorkflowId: env.DIDIT_WORKFLOW_IDENTITY,
    driverLicenseWorkflowId: env.DIDIT_WORKFLOW_DRIVER_LICENSE,
  });
}

function resolveBackgroundCheckWorkflowId(): string {
  return resolveDiditWorkflowId({
    flow: 'background_check',
    defaultWorkflowId: env.DIDIT_WORKFLOW_ID,
    identityWorkflowId: env.DIDIT_WORKFLOW_IDENTITY,
    driverLicenseWorkflowId: env.DIDIT_WORKFLOW_DRIVER_LICENSE,
    backgroundCheckWorkflowId: env.DIDIT_WORKFLOW_DRIVER_BACKGROUND_CHECK,
  });
}

function buildDiditConfig(workflowId: string): {
  apiKey: string;
  workflowId: string;
  apiBaseUrl: string;
} {
  return {
    apiKey: env.DIDIT_API_KEY,
    workflowId,
    apiBaseUrl: env.DIDIT_API_BASE_URL,
  };
}

async function assertDiditMonthlyCapacity(): Promise<void> {
  if (env.DIDIT_MONTHLY_FREE_QUOTA === 0) {
    throw new DiditCapacityExceededError(env.DIDIT_MONTHLY_FREE_QUOTA);
  }

  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const rows = await db
    .select({ value: count() })
    .from(verificationSessions)
    .where(
      and(
        eq(verificationSessions.provider, 'didit'),
        gte(verificationSessions.createdAt, monthStart),
      ),
    );

  const used = rows[0]?.value ?? 0;

  if (used >= env.DIDIT_MONTHLY_FREE_QUOTA) {
    throw new DiditCapacityExceededError(env.DIDIT_MONTHLY_FREE_QUOTA);
  }
}

function hasDecisionContent(decision: unknown): boolean {
  if (decision === null || decision === undefined) {
    return false;
  }

  if (Array.isArray(decision)) {
    return decision.length > 0;
  }

  if (typeof decision === 'object') {
    return Object.keys(decision as Record<string, unknown>).length > 0;
  }

  return false;
}

function shouldFetchDecisionByStatus(status: DiditSessionStatus): boolean {
  return status === 'Approved' || status === 'Declined' || status === 'In Review';
}

function requireInsertedRow<T>(rows: T[], entityName: string): T {
  const [row] = rows;

  if (!row) {
    throw new Error(`Failed to persist ${entityName}`);
  }

  return row;
}

export class DiditCapacityExceededError extends Error {
  constructor(public readonly quota: number) {
    super('Didit monthly verification capacity is full');
    this.name = 'DiditCapacityExceededError';
  }
}

export class MercadoPagoConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MercadoPagoConfigError';
  }
}

function buildMercadoPagoOAuthConfig() {
  if (!env.MERCADO_PAGO_OAUTH_CLIENT_ID) {
    throw new MercadoPagoConfigError('MERCADO_PAGO_OAUTH_CLIENT_ID is required');
  }

  if (!env.MERCADO_PAGO_OAUTH_CLIENT_SECRET) {
    throw new MercadoPagoConfigError('MERCADO_PAGO_OAUTH_CLIENT_SECRET is required');
  }

  return {
    clientId: env.MERCADO_PAGO_OAUTH_CLIENT_ID,
    clientSecret: env.MERCADO_PAGO_OAUTH_CLIENT_SECRET,
    redirectUrl: env.MERCADO_PAGO_OAUTH_REDIRECT_URL,
    environment: env.MERCADO_PAGO_OAUTH_ENV,
  };
}

async function ensureUserExists(userId: string): Promise<{
  id: string;
  fullName: string;
  email: string;
  verificationLevel: VerificationLevel;
  countryCode: string | null;
  driverLicenseIssuerCountry: string | null;
}> {
  const existing = await db
    .select({
      id: users.id,
      fullName: users.fullName,
      email: users.email,
      verificationLevel: users.verificationLevel,
      countryCode: users.countryCode,
      driverLicenseIssuerCountry: users.driverLicenseIssuerCountry,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!existing[0]) {
    throw new Error('User not found');
  }

  return {
    id: existing[0].id,
    fullName: existing[0].fullName,
    email: existing[0].email,
    verificationLevel: existing[0].verificationLevel,
    countryCode: existing[0].countryCode,
    driverLicenseIssuerCountry: existing[0].driverLicenseIssuerCountry,
  };
}

async function persistNewVerification(
  user: {
    id: string;
    verificationLevel: VerificationLevel;
    countryCode: string | null;
  },
  payload: VerificationStartRequest,
  purpose: VerificationPurpose,
  consentVersion: string,
  callbackUrl: string,
  diditSession: CreateDiditSessionResult,
): Promise<{
  verificationId: string;
  localStatus: LocalKycStatus;
  level: VerificationLevel;
}> {
  const localStatus = mapDiditStatusToLocalStatus(diditSession.status);
  const outcome = mapDiditStatusToOutcome(diditSession.status);
  const optimisticLevel: VerificationLevel =
    diditSession.status === 'Approved' && purpose !== 'driver_background_check'
      ? purposeTargetLevel(purpose)
      : 'unverified';

  const insertedSession = await db
    .insert(verificationSessions)
    .values({
      userId: user.id,
      provider: 'didit',
      providerSessionId: diditSession.sessionId,
      providerSessionNumber: diditSession.sessionNumber,
      providerStatus: diditSession.status,
      localStatus,
      workflowId: diditSession.workflowId,
      callbackUrl,
      verificationUrl: diditSession.verificationUrl,
      sessionToken: diditSession.sessionToken,
      vendorData: diditSession.vendorData,
      metadata: {
        purpose,
        hasArgentineDriversLicense: payload.hasArgentineDriversLicense,
        identityDocumentPreference: payload.identityDocumentPreference ?? null,
        source: 'car-app',
      },
      decision: {},
      consentVersion,
      consentAcceptedAt: new Date(),
      updatedAt: new Date(),
      completedAt:
        diditSession.status === 'Approved' || diditSession.status === 'Declined'
          ? new Date()
          : null,
    })
    .returning({ id: verificationSessions.id });

  const insertedSessionRow = requireInsertedRow(insertedSession, 'verification session');

  const insertedVerification = await db
    .insert(userVerifications)
    .values({
      userId: user.id,
      provider: 'didit',
      purpose,
      targetLevel: purposeTargetLevel(purpose),
      achievedLevel: optimisticLevel,
      status: outcome,
      verificationSessionId: insertedSessionRow.id,
      countryCode: payload.hasArgentineDriversLicense ? 'AR' : null,
      metadata: {
        providerStatus: diditSession.status,
        localStatus,
      },
      reviewedAt: outcome === 'pending' ? null : new Date(),
      updatedAt: new Date(),
    })
    .returning({ id: userVerifications.id });

  const insertedVerificationRow = requireInsertedRow(insertedVerification, 'user verification');

  const mergedLevel = maxVerificationLevel(user.verificationLevel, optimisticLevel);

  await db
    .update(users)
    .set({
      verificationStatus: localStatus,
      verificationLevel: mergedLevel,
      declaredHasArgentineLicense: payload.hasArgentineDriversLicense,
      countryCode: payload.hasArgentineDriversLicense ? 'AR' : user.countryCode,
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id));

  return {
    verificationId: insertedVerificationRow.id,
    localStatus,
    level: mergedLevel,
  };
}

export async function startVerification(
  input: VerificationStartRequest,
): Promise<VerificationStartResponse> {
  const payload = verificationStartRequestSchema.parse(input);
  const user = await ensureUserExists(payload.userId);
  const callbackUrl = payload.callbackUrl ?? env.DIDIT_CALLBACK_URL;
  const purpose = toVerificationPurpose(payload.hasArgentineDriversLicense);
  const workflowId = resolveWorkflowId(payload.hasArgentineDriversLicense);

  await assertDiditMonthlyCapacity();

  const diditSession = await createDiditSession(buildDiditConfig(workflowId), {
    userId: payload.userId,
    callbackUrl,
    language: payload.language,
    metadata: {
      consentVersion: payload.consentVersion,
      purpose,
      source: 'car-app',
    },
    expectedDetails: payload.hasArgentineDriversLicense
      ? {
          expectedDocumentTypes: ['DL'],
        }
      : {
          expectedDocumentTypes: payload.identityDocumentPreference === 'passport' ? ['P'] : ['ID'],
        },
  });

  const persisted = await persistNewVerification(
    user,
    payload,
    purpose,
    payload.consentVersion,
    callbackUrl,
    diditSession,
  );

  return {
    provider: 'didit',
    verificationId: persisted.verificationId,
    sessionId: diditSession.sessionId,
    sessionToken: diditSession.sessionToken,
    verificationUrl: diditSession.verificationUrl,
    providerStatus: diditSession.status,
    localStatus: persisted.localStatus,
    level: persisted.level,
    purpose,
    canDrive: canDriveFromLevel(persisted.level),
  };
}

export async function startDriverBackgroundCheck(
  input: DriverBackgroundCheckStartRequest,
): Promise<DriverBackgroundCheckStartResponse> {
  const payload = driverBackgroundCheckStartRequestSchema.parse(input);
  const user = await ensureUserExists(payload.userId);
  const callbackUrl = payload.callbackUrl ?? env.DIDIT_CALLBACK_URL;
  const purpose: VerificationPurpose = 'driver_background_check';
  const workflowId = resolveBackgroundCheckWorkflowId();

  await assertDiditMonthlyCapacity();

  const diditSession = await createDiditSession(buildDiditConfig(workflowId), {
    userId: payload.userId,
    callbackUrl,
    language: payload.language,
    metadata: {
      consentVersion: payload.consentVersion,
      purpose,
      source: 'car-app',
    },
  });

  const verificationPayload: VerificationStartRequest = {
    userId: payload.userId,
    consentAccepted: payload.consentAccepted,
    consentVersion: payload.consentVersion,
    hasArgentineDriversLicense: false,
    callbackUrl,
    language: payload.language,
  };

  const persisted = await persistNewVerification(
    user,
    verificationPayload,
    purpose,
    payload.consentVersion,
    callbackUrl,
    diditSession,
  );

  return {
    provider: 'didit',
    verificationId: persisted.verificationId,
    sessionId: diditSession.sessionId,
    sessionToken: diditSession.sessionToken,
    verificationUrl: diditSession.verificationUrl,
    providerStatus: diditSession.status,
    localStatus: persisted.localStatus,
    purpose,
  };
}

export async function createKycSession(input: KycSessionCreateRequest): Promise<{
  provider: 'didit';
  sessionId: string;
  sessionToken: string;
  verificationUrl: string;
  providerStatus: DiditSessionStatus;
  localStatus: LocalKycStatus;
}> {
  const payload = kycSessionCreateRequestSchema.parse(input);
  const started = await startVerification({
    userId: payload.userId,
    consentAccepted: payload.consentAccepted,
    consentVersion: payload.consentVersion,
    callbackUrl: payload.callbackUrl,
    language: payload.language,
    hasArgentineDriversLicense: false,
    identityDocumentPreference: 'dni_selfie',
  });

  return {
    provider: 'didit',
    sessionId: started.sessionId,
    sessionToken: started.sessionToken,
    verificationUrl: started.verificationUrl,
    providerStatus: started.providerStatus,
    localStatus: started.localStatus,
  };
}

export async function startMercadoPagoIdentityValidation(
  input: MercadoPagoIdentityStartRequest,
): Promise<MercadoPagoIdentityStartResponse> {
  const payload = mercadoPagoIdentityStartRequestSchema.parse(input);
  const user = await ensureUserExists(payload.userId);
  const dni = extractArgentineDniForComparison(payload.dni);

  if (!dni || !isValidArgentineDni(dni)) {
    throw new Error('DNI must contain 7 or 8 digits');
  }

  const config = buildMercadoPagoOAuthConfig();
  const state = createMercadoPagoOAuthState();
  const codeVerifier = createMercadoPagoPkceVerifier();
  const codeChallenge = createMercadoPagoPkceChallenge(codeVerifier);
  const now = new Date();
  const inserted = await db
    .insert(mercadoPagoIdentityAttempts)
    .values({
      userId: user.id,
      state,
      dniHash: hashMercadoPagoDni(dni),
      providerEnvironment: config.environment,
      status: 'pending',
      codeVerifier,
      metadata: {
        source: 'car-app',
      },
      updatedAt: now,
      expiresAt: new Date(now.getTime() + MERCADO_PAGO_ATTEMPT_TTL_MS),
    })
    .returning({ id: mercadoPagoIdentityAttempts.id });

  const row = requireInsertedRow(inserted, 'Mercado Pago identity attempt');

  return {
    provider: 'mercado_pago',
    providerEnvironment: config.environment,
    attemptId: row.id,
    authorizationUrl: buildMercadoPagoAuthorizationUrl({ config, state, codeChallenge }),
  };
}

export async function completeMercadoPagoIdentityValidation(input: {
  code: string;
  state: string;
}): Promise<MercadoPagoIdentityStatusResponse> {
  const config = buildMercadoPagoOAuthConfig();
  const attempts = await db
    .select({
      id: mercadoPagoIdentityAttempts.id,
      userId: mercadoPagoIdentityAttempts.userId,
      dniHash: mercadoPagoIdentityAttempts.dniHash,
      providerEnvironment: mercadoPagoIdentityAttempts.providerEnvironment,
      status: mercadoPagoIdentityAttempts.status,
      result: mercadoPagoIdentityAttempts.result,
      codeVerifier: mercadoPagoIdentityAttempts.codeVerifier,
      expiresAt: mercadoPagoIdentityAttempts.expiresAt,
      consumedAt: mercadoPagoIdentityAttempts.consumedAt,
      fullName: users.fullName,
    })
    .from(mercadoPagoIdentityAttempts)
    .innerJoin(users, eq(users.id, mercadoPagoIdentityAttempts.userId))
    .where(eq(mercadoPagoIdentityAttempts.state, input.state))
    .limit(1);

  const attempt = attempts[0];

  if (!attempt) {
    return {
      provider: 'mercado_pago',
      providerEnvironment: config.environment,
      attemptId: UNKNOWN_MERCADO_PAGO_ATTEMPT_ID,
      status: 'failed',
      result: 'state_mismatch',
      canFallbackToDidit: true,
    };
  }

  if (attempt.status !== 'pending') {
    const status = normalizeMercadoPagoStatus(attempt.status);

    return {
      provider: 'mercado_pago',
      providerEnvironment: config.environment,
      attemptId: attempt.id,
      status,
      result: normalizeMercadoPagoResult(attempt.result),
      canFallbackToDidit: status !== 'approved',
    };
  }

  const now = new Date();

  if (attempt.consumedAt) {
    return {
      provider: 'mercado_pago',
      providerEnvironment: config.environment,
      attemptId: attempt.id,
      status: 'failed',
      result: 'provider_error',
      canFallbackToDidit: true,
    };
  }

  if (attempt.expiresAt <= now) {
    await db
      .update(mercadoPagoIdentityAttempts)
      .set({
        status: 'failed',
        result: 'provider_error',
        failureCode: 'expired',
        failureReason: 'OAuth authorization code expired',
        codeVerifier: null,
        consumedAt: now,
        updatedAt: now,
        completedAt: now,
      })
      .where(eq(mercadoPagoIdentityAttempts.id, attempt.id));

    return {
      provider: 'mercado_pago',
      providerEnvironment: config.environment,
      attemptId: attempt.id,
      status: 'failed',
      result: 'provider_error',
      canFallbackToDidit: true,
    };
  }

  if (!attempt.codeVerifier) {
    await db
      .update(mercadoPagoIdentityAttempts)
      .set({
        status: 'failed',
        result: 'provider_error',
        failureCode: 'missing_pkce_verifier',
        failureReason: 'PKCE verifier was not available',
        consumedAt: now,
        updatedAt: now,
        completedAt: now,
      })
      .where(eq(mercadoPagoIdentityAttempts.id, attempt.id));

    return {
      provider: 'mercado_pago',
      providerEnvironment: config.environment,
      attemptId: attempt.id,
      status: 'failed',
      result: 'provider_error',
      canFallbackToDidit: true,
    };
  }

  const claimed = await db.transaction(async (tx) =>
    tx
      .update(mercadoPagoIdentityAttempts)
      .set({
        consumedAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(mercadoPagoIdentityAttempts.id, attempt.id),
          eq(mercadoPagoIdentityAttempts.status, 'pending'),
          isNull(mercadoPagoIdentityAttempts.consumedAt),
        ),
      )
      .returning({ id: mercadoPagoIdentityAttempts.id }),
  );

  if (!claimed[0]) {
    return {
      provider: 'mercado_pago',
      providerEnvironment: config.environment,
      attemptId: attempt.id,
      status: 'failed',
      result: 'provider_error',
      canFallbackToDidit: true,
    };
  }

  let approvedByProvider = false;
  let validationForRecovery: MercadoPagoIdentityValidation | null = null;

  try {
    const token = await exchangeMercadoPagoAuthorizationCode({
      config,
      code: input.code,
      codeVerifier: attempt.codeVerifier,
    });
    const profile = await fetchMercadoPagoIdentityProfile({
      config,
      accessToken: token.accessToken,
    });
    const validation = validateMercadoPagoIdentity({
      expectedDniHash: attempt.dniHash,
      expectedName: attempt.fullName,
      profile,
    });
    const approved = validation.result === 'matched';
    approvedByProvider = approved;
    validationForRecovery = validation;
    const completedAt = new Date();
    const providerUserId = profile.id ?? (token.userId ? String(token.userId) : null);

    await db.transaction(async (tx) => {
      await tx
        .update(mercadoPagoIdentityAttempts)
        .set({
          status: approved ? 'approved' : 'failed',
          result: validation.result,
          matchScoreBucket: validation.matchScoreBucket,
          providerUserId: providerUserId ? hashMercadoPagoProviderUserId(providerUserId) : null,
          codeVerifier: null,
          failureCode: approved ? null : validation.result,
          failureReason: approved ? null : validation.result,
          metadata: {
            dniMatches: validation.dniMatches,
            hasProviderName: Boolean(profile.fullName ?? profile.firstName ?? profile.lastName),
            hasProviderDni: Boolean(profile.identificationNumber),
            providerIdentificationType: profile.identificationType ?? null,
            nameScoreBucket: validation.matchScoreBucket,
          },
          updatedAt: completedAt,
          completedAt,
        })
        .where(eq(mercadoPagoIdentityAttempts.id, attempt.id));

      if (!approved) {
        return;
      }

      await persistMercadoPagoIdentityGrant(tx, {
        userId: attempt.userId,
        attemptId: attempt.id,
        providerEnvironment: config.environment,
        matchScoreBucket: validation.matchScoreBucket,
        completedAt,
      });
    });

    return {
      provider: 'mercado_pago',
      providerEnvironment: config.environment,
      attemptId: attempt.id,
      status: approved ? 'approved' : 'failed',
      result: validation.result,
      canFallbackToDidit: !approved,
    };
  } catch (error) {
    const result = approvedByProvider ? 'persistence_error' : 'provider_error';
    const failedAt = new Date();

    if (approvedByProvider) {
      await db
        .update(mercadoPagoIdentityAttempts)
        .set({
          status: 'failed',
          result,
          matchScoreBucket: validationForRecovery?.matchScoreBucket ?? null,
          failureCode: result,
          failureReason: error instanceof Error ? error.message.slice(0, 120) : result,
          metadata: validationForRecovery
            ? {
                recoveryRequired: true,
                dniMatches: validationForRecovery.dniMatches,
                nameScoreBucket: validationForRecovery.matchScoreBucket,
              }
            : { recoveryRequired: true },
          codeVerifier: null,
          updatedAt: failedAt,
          completedAt: failedAt,
        })
        .where(eq(mercadoPagoIdentityAttempts.id, attempt.id));

      return {
        provider: 'mercado_pago',
        providerEnvironment: config.environment,
        attemptId: attempt.id,
        status: 'failed',
        result,
        canFallbackToDidit: false,
      };
    }

    await db
      .update(mercadoPagoIdentityAttempts)
      .set({
        status: 'failed',
        result,
        failureCode: result,
        failureReason: error instanceof Error ? error.message.slice(0, 120) : result,
        codeVerifier: null,
        updatedAt: failedAt,
        completedAt: failedAt,
      })
      .where(eq(mercadoPagoIdentityAttempts.id, attempt.id));

    return {
      provider: 'mercado_pago',
      providerEnvironment: config.environment,
      attemptId: attempt.id,
      status: 'failed',
      result,
      canFallbackToDidit: true,
    };
  }
}

export async function getMercadoPagoIdentityValidationStatus(input: {
  userId: string;
  attemptId: string;
}): Promise<MercadoPagoIdentityStatusResponse> {
  const attempts = await db
    .select({
      id: mercadoPagoIdentityAttempts.id,
      providerEnvironment: mercadoPagoIdentityAttempts.providerEnvironment,
      matchScoreBucket: mercadoPagoIdentityAttempts.matchScoreBucket,
      status: mercadoPagoIdentityAttempts.status,
      result: mercadoPagoIdentityAttempts.result,
    })
    .from(mercadoPagoIdentityAttempts)
    .where(
      and(
        eq(mercadoPagoIdentityAttempts.id, input.attemptId),
        eq(mercadoPagoIdentityAttempts.userId, input.userId),
      ),
    )
    .limit(1);

  const attempt = attempts[0];

  if (!attempt) {
    throw new Error('Mercado Pago identity attempt not found');
  }

  const status = normalizeMercadoPagoStatus(attempt.status);
  const providerEnvironment = normalizeMercadoPagoEnvironment(attempt.providerEnvironment);

  if (attempt.result === 'persistence_error') {
    const recoveredAt = new Date();

    try {
      await db.transaction(async (tx) => {
        await persistMercadoPagoIdentityGrant(tx, {
          userId: input.userId,
          attemptId: attempt.id,
          providerEnvironment,
          matchScoreBucket: normalizeMercadoPagoMatchScoreBucket(attempt.matchScoreBucket),
          completedAt: recoveredAt,
        });
        await tx
          .update(mercadoPagoIdentityAttempts)
          .set({
            status: 'approved',
            result: 'matched',
            failureCode: null,
            failureReason: null,
            updatedAt: recoveredAt,
          })
          .where(eq(mercadoPagoIdentityAttempts.id, attempt.id));
      });
    } catch {
      return {
        provider: 'mercado_pago',
        providerEnvironment,
        attemptId: attempt.id,
        status: 'failed',
        result: 'persistence_error',
        canFallbackToDidit: false,
      };
    }

    return {
      provider: 'mercado_pago',
      providerEnvironment,
      attemptId: attempt.id,
      status: 'approved',
      result: 'matched',
      canFallbackToDidit: false,
    };
  }

  return {
    provider: 'mercado_pago',
    providerEnvironment,
    attemptId: attempt.id,
    status,
    result: normalizeMercadoPagoResult(attempt.result),
    canFallbackToDidit: status !== 'approved',
  };
}

export async function joinKycWaitlist(
  input: KycWaitlistJoinRequest,
): Promise<KycWaitlistJoinResponse> {
  const payload = kycWaitlistJoinRequestSchema.parse(input);
  const user = await ensureUserExists(payload.userId);
  const now = new Date();
  const inserted = await db
    .insert(kycWaitlistEntries)
    .values({
      userId: user.id,
      email: user.email,
      source: payload.source,
      reason: payload.reason,
      status: 'joined',
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing({
      target: [kycWaitlistEntries.userId, kycWaitlistEntries.reason],
    })
    .returning({ id: kycWaitlistEntries.id });

  if (inserted[0]) {
    return {
      ok: true,
      waitlistId: inserted[0].id,
      status: 'joined',
    };
  }

  const existing = await db
    .select({ id: kycWaitlistEntries.id })
    .from(kycWaitlistEntries)
    .where(
      and(eq(kycWaitlistEntries.userId, user.id), eq(kycWaitlistEntries.reason, payload.reason)),
    )
    .limit(1);

  const row = requireInsertedRow(existing, 'KYC waitlist entry');

  return {
    ok: true,
    waitlistId: row.id,
    status: 'already_joined',
  };
}

export async function getLatestKycStatus(userId: string): Promise<{
  userId: string;
  localStatus: LocalKycStatus;
  providerStatus: string | null;
  sessionToken: string | null;
  verificationUrl: string | null;
  updatedAt: string | null;
}> {
  await ensureUserExists(userId);

  const latest = await db
    .select({
      localStatus: verificationSessions.localStatus,
      providerStatus: verificationSessions.providerStatus,
      sessionToken: verificationSessions.sessionToken,
      verificationUrl: verificationSessions.verificationUrl,
      updatedAt: verificationSessions.updatedAt,
    })
    .from(verificationSessions)
    .where(eq(verificationSessions.userId, userId))
    .orderBy(desc(verificationSessions.createdAt))
    .limit(1);

  if (!latest[0]) {
    return {
      userId,
      localStatus: 'unverified',
      providerStatus: null,
      sessionToken: null,
      verificationUrl: null,
      updatedAt: null,
    };
  }

  return {
    userId,
    localStatus: normalizeStoredLocalStatus(latest[0].localStatus),
    providerStatus: latest[0].providerStatus,
    sessionToken: latest[0].sessionToken,
    verificationUrl: latest[0].verificationUrl,
    updatedAt: latest[0].updatedAt?.toISOString() ?? null,
  };
}

export function validateDiditWebhookSignature(input: VerifyDiditWebhookSignatureInput): boolean {
  return verifyDiditWebhookSignature(input);
}

async function upsertDriverDocumentFromDidit(input: {
  userId: string;
  userVerificationId: string;
  status: DriverDocumentStatus;
  decision: unknown;
  reason: string | null;
}): Promise<void> {
  const extracted = extractDiditLicenseDecision(input.decision);
  const existingDocument = await db
    .select({ id: driverDocuments.id })
    .from(driverDocuments)
    .where(eq(driverDocuments.userVerificationId, input.userVerificationId))
    .orderBy(desc(driverDocuments.createdAt))
    .limit(1);

  const payload = {
    status: input.status,
    issuingCountry: extracted.issuingCountry ?? 'AR',
    licenseNumber: extracted.licenseNumber,
    licenseCategory: extracted.licenseCategory,
    expiresAt: extracted.expiresAt ? new Date(extracted.expiresAt) : null,
    providerPayload:
      typeof input.decision === 'object' && input.decision !== null ? input.decision : {},
    rejectionReason: input.reason,
    reviewedAt: new Date(),
    updatedAt: new Date(),
  };

  if (existingDocument[0]) {
    await db
      .update(driverDocuments)
      .set(payload)
      .where(eq(driverDocuments.id, existingDocument[0].id));
    return;
  }

  await db.insert(driverDocuments).values({
    userId: input.userId,
    userVerificationId: input.userVerificationId,
    documentType: 'argentina_driver_license',
    ...payload,
  });
}

function mergeMetadata(
  sessionMetadata: unknown,
  webhookMetadata: Record<string, unknown> | undefined,
): Record<string, unknown> {
  const fromSession =
    typeof sessionMetadata === 'object' && sessionMetadata !== null
      ? (sessionMetadata as Record<string, unknown>)
      : {};

  return {
    ...fromSession,
    ...(webhookMetadata ?? {}),
  };
}

function buildUpdatedLevel(input: {
  currentLevel: VerificationLevel;
  purpose: VerificationPurpose;
  providerStatus: DiditSessionStatus;
  decision: unknown;
}): VerificationLevel {
  if (input.providerStatus !== 'Approved') {
    return input.currentLevel;
  }

  if (input.purpose === 'onboarding_identity') {
    return maxVerificationLevel(input.currentLevel, 'identity_verified');
  }

  if (input.purpose === 'driver_background_check') {
    return input.currentLevel;
  }

  if (isArgentineDriverLicenseDecision(input.decision)) {
    return maxVerificationLevel(input.currentLevel, 'driver_license_verified');
  }

  return maxVerificationLevel(input.currentLevel, 'identity_verified');
}

export async function submitManualDriverLicense(input: ManualDriverLicenseSubmission): Promise<{
  verificationId: string;
  documentId: string;
  status: DriverDocumentStatus;
  canDrive: boolean;
  requiresReview: boolean;
  level: VerificationLevel;
}> {
  const payload = manualDriverLicenseSubmissionSchema.parse(input);
  const user = await ensureUserExists(payload.userId);

  const validation = validateManualDriverLicenseSubmission({
    issuingCountry: payload.issuingCountry,
    licenseNumber: payload.licenseNumber,
    expiresAt: payload.expiresAt,
    frontEvidenceUrl: payload.frontEvidenceUrl,
    backEvidenceUrl: payload.backEvidenceUrl,
    selfieEvidenceUrl: payload.selfieEvidenceUrl,
  });

  const manualStatus = validation.status;
  const verificationOutcome: VerificationOutcomeStatus =
    manualStatus === 'approved'
      ? 'approved'
      : manualStatus === 'rejected'
        ? 'rejected'
        : 'requires_review';

  const insertedManual = await db
    .insert(manualVerifications)
    .values({
      userId: payload.userId,
      kind: 'driver_license',
      status: manualStatus,
      notes: payload.notes,
    })
    .returning({ id: manualVerifications.id });

  const insertedManualRow = requireInsertedRow(insertedManual, 'manual verification');

  const achievedLevel: VerificationLevel =
    manualStatus === 'approved' ? 'driver_license_verified' : 'unverified';

  const insertedVerification = await db
    .insert(userVerifications)
    .values({
      userId: payload.userId,
      provider: 'manual',
      purpose: 'driver_upgrade',
      targetLevel: 'driver_license_verified',
      achievedLevel,
      status: verificationOutcome,
      manualVerificationId: insertedManualRow.id,
      countryCode: validation.normalizedCountry,
      notes: validation.reason,
      metadata: {
        source: 'manual_driver_license_submission',
      },
      reviewedAt: manualStatus === 'requires_review' ? null : new Date(),
      updatedAt: new Date(),
    })
    .returning({ id: userVerifications.id });

  const insertedVerificationRow = requireInsertedRow(insertedVerification, 'user verification');

  const insertedDocument = await db
    .insert(driverDocuments)
    .values({
      userId: payload.userId,
      userVerificationId: insertedVerificationRow.id,
      documentType: 'argentina_driver_license',
      status: manualStatus,
      issuingCountry: validation.normalizedCountry,
      licenseNumber: payload.licenseNumber,
      licenseCategory: payload.licenseCategory,
      expiresAt: payload.expiresAt ? new Date(payload.expiresAt) : null,
      frontEvidenceUrl: payload.frontEvidenceUrl,
      backEvidenceUrl: payload.backEvidenceUrl,
      selfieEvidenceUrl: payload.selfieEvidenceUrl,
      rejectionReason: validation.reason,
      reviewedAt: manualStatus === 'requires_review' ? null : new Date(),
      updatedAt: new Date(),
    })
    .returning({ id: driverDocuments.id });

  const insertedDocumentRow = requireInsertedRow(insertedDocument, 'driver document');

  const updatedLevel = maxVerificationLevel(user.verificationLevel, achievedLevel);

  await db
    .update(users)
    .set({
      verificationLevel: updatedLevel,
      verificationStatus: mapVerificationLevelToLegacyStatus(updatedLevel),
      declaredHasArgentineLicense: true,
      countryCode: validation.normalizedCountry,
      driverLicenseIssuerCountry: validation.normalizedCountry,
      driverLicenseNumber: payload.licenseNumber,
      driverLicenseCategory: payload.licenseCategory ?? null,
      driverLicenseExpiresAt: payload.expiresAt ? new Date(payload.expiresAt) : null,
      driverLicenseVerifiedAt: manualStatus === 'approved' ? new Date() : null,
      updatedAt: new Date(),
    })
    .where(eq(users.id, payload.userId));

  return {
    verificationId: insertedVerificationRow.id,
    documentId: insertedDocumentRow.id,
    status: manualStatus,
    canDrive: canDriveFromLevel(updatedLevel),
    requiresReview: manualStatus === 'requires_review',
    level: updatedLevel,
  };
}

export async function computeCanDrive(userId: string): Promise<CanDriveResponse> {
  const user = await db
    .select({
      id: users.id,
      verificationLevel: users.verificationLevel,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user[0]) {
    return canDriveResponseSchema.parse({
      userId,
      canDrive: false,
      level: 'unverified',
      reasonCode: 'USER_NOT_FOUND',
      requiredAction: 'Create an account before publishing trips.',
    });
  }

  if (
    user[0].verificationLevel === 'identity_verified' ||
    user[0].verificationLevel === 'driver_license_verified'
  ) {
    return canDriveResponseSchema.parse({
      userId,
      canDrive: true,
      level: user[0].verificationLevel,
      reasonCode: 'OK',
      requiredAction: null,
    });
  }

  return canDriveResponseSchema.parse({
    userId,
    canDrive: false,
    level: user[0].verificationLevel,
    reasonCode: 'IDENTITY_VERIFICATION_REQUIRED',
    requiredAction: 'Complete identity verification to publish trips.',
  });
}

export async function processDiditWebhook(
  body: unknown,
  signatureVerified: boolean,
): Promise<{ processed: boolean; sessionId: string }> {
  const payload = diditWebhookPayloadSchema.parse(body);
  const localStatus = mapDiditStatusToLocalStatus(payload.status);
  const outcome = mapDiditStatusToOutcome(payload.status);

  const existing = await db
    .select({
      id: verificationSessions.id,
      userId: verificationSessions.userId,
      providerStatus: verificationSessions.providerStatus,
      localStatus: verificationSessions.localStatus,
      metadata: verificationSessions.metadata,
      decision: verificationSessions.decision,
    })
    .from(verificationSessions)
    .where(eq(verificationSessions.providerSessionId, payload.session_id))
    .limit(1);

  if (!existing[0]) {
    throw new Error('Verification session not found for webhook payload');
  }

  let resolvedDecision: unknown = payload.decision ?? {};
  let decisionSource: 'webhook' | 'api' | 'none' = hasDecisionContent(payload.decision)
    ? 'webhook'
    : 'none';

  if (decisionSource === 'none' && shouldFetchDecisionByStatus(payload.status)) {
    try {
      resolvedDecision = await retrieveDiditSessionDecision(
        buildDiditConfig(env.DIDIT_WORKFLOW_ID),
        {
          sessionId: payload.session_id,
        },
      );

      decisionSource = hasDecisionContent(resolvedDecision) ? 'api' : 'none';
    } catch {
      resolvedDecision = payload.decision ?? {};
    }
  }

  const shouldSkipStatusUpdate =
    existing[0].providerStatus === payload.status &&
    existing[0].localStatus === localStatus &&
    payload.webhook_type === 'status.updated' &&
    (hasDecisionContent(existing[0].decision) || !shouldFetchDecisionByStatus(payload.status));

  if (shouldSkipStatusUpdate) {
    await db.insert(verificationEvents).values({
      verificationSessionId: existing[0].id,
      providerStatus: payload.status,
      webhookType: payload.webhook_type,
      payload: payload,
      signatureVerified,
    });

    return {
      processed: true,
      sessionId: payload.session_id,
    };
  }

  const linkedVerification = await db
    .select({
      id: userVerifications.id,
      purpose: userVerifications.purpose,
      achievedLevel: userVerifications.achievedLevel,
      metadata: userVerifications.metadata,
    })
    .from(userVerifications)
    .where(eq(userVerifications.verificationSessionId, existing[0].id))
    .orderBy(desc(userVerifications.createdAt))
    .limit(1);

  const purpose = normalizePurpose(
    linkedVerification[0]?.purpose ??
      (typeof existing[0].metadata === 'object' && existing[0].metadata !== null
        ? (existing[0].metadata as Record<string, unknown>).purpose
        : null),
  );

  const extracted = extractDiditLicenseDecision(resolvedDecision);

  const userSnapshot = await ensureUserExists(existing[0].userId);
  const updatedLevel = buildUpdatedLevel({
    currentLevel: userSnapshot.verificationLevel,
    purpose,
    providerStatus: payload.status,
    decision: resolvedDecision,
  });

  const mergedMetadata = mergeMetadata(existing[0].metadata, payload.metadata);

  await db
    .update(verificationSessions)
    .set({
      providerStatus: payload.status,
      localStatus,
      decision: resolvedDecision,
      metadata: mergedMetadata,
      updatedAt: new Date(),
      completedAt:
        payload.status === 'Approved' ||
        payload.status === 'Declined' ||
        payload.status === 'Kyc Expired'
          ? new Date()
          : null,
    })
    .where(eq(verificationSessions.id, existing[0].id));

  if (linkedVerification[0]) {
    await db
      .update(userVerifications)
      .set({
        achievedLevel: updatedLevel,
        status: outcome,
        countryCode: extracted.issuingCountry,
        metadata: {
          ...mergeMetadata(linkedVerification[0].metadata, payload.metadata),
          decisionExtracted: extracted,
          diditDecisionSource: decisionSource,
        },
        reviewedAt: outcome === 'pending' ? null : new Date(),
        updatedAt: new Date(),
      })
      .where(eq(userVerifications.id, linkedVerification[0].id));

    if (
      purpose !== 'onboarding_identity' &&
      purpose !== 'driver_background_check' &&
      outcome !== 'pending'
    ) {
      const isArgentine = isArgentineDriverLicenseDecision(resolvedDecision);

      await upsertDriverDocumentFromDidit({
        userId: existing[0].userId,
        userVerificationId: linkedVerification[0].id,
        status: outcome === 'approved' ? (isArgentine ? 'approved' : 'rejected') : 'rejected',
        decision: resolvedDecision,
        reason:
          outcome === 'approved' && !isArgentine
            ? 'Only Argentine driver licenses are accepted for driver-license verification.'
            : null,
      });
    }
  } else {
    const insertedVerification = await db
      .insert(userVerifications)
      .values({
        userId: existing[0].userId,
        provider: 'didit',
        purpose,
        targetLevel: purposeTargetLevel(purpose),
        achievedLevel: updatedLevel,
        status: outcome,
        verificationSessionId: existing[0].id,
        countryCode: extracted.issuingCountry,
        metadata: {
          ...mergedMetadata,
          decisionExtracted: extracted,
          diditDecisionSource: decisionSource,
        },
        reviewedAt: outcome === 'pending' ? null : new Date(),
        updatedAt: new Date(),
      })
      .returning({ id: userVerifications.id });

    const insertedVerificationRow = requireInsertedRow(insertedVerification, 'user verification');

    if (
      purpose !== 'onboarding_identity' &&
      purpose !== 'driver_background_check' &&
      outcome !== 'pending'
    ) {
      const isArgentine = isArgentineDriverLicenseDecision(resolvedDecision);

      await upsertDriverDocumentFromDidit({
        userId: existing[0].userId,
        userVerificationId: insertedVerificationRow.id,
        status: outcome === 'approved' ? (isArgentine ? 'approved' : 'rejected') : 'rejected',
        decision: resolvedDecision,
        reason:
          outcome === 'approved' && !isArgentine
            ? 'Only Argentine driver licenses are accepted for driver-license verification.'
            : null,
      });
    }
  }

  const legacyStatus =
    updatedLevel === 'identity_verified' || updatedLevel === 'driver_license_verified'
      ? 'dni_verified'
      : localStatus;

  const updates: {
    verificationStatus: LocalKycStatus;
    verificationLevel: VerificationLevel;
    countryCode?: string;
    driverLicenseIssuerCountry?: string | null;
    driverLicenseNumber?: string | null;
    driverLicenseCategory?: string | null;
    driverLicenseExpiresAt?: Date | null;
    driverLicenseVerifiedAt?: Date | null;
    updatedAt: Date;
  } = {
    verificationStatus: legacyStatus,
    verificationLevel: updatedLevel,
    updatedAt: new Date(),
  };

  if (
    purpose !== 'onboarding_identity' &&
    purpose !== 'driver_background_check' &&
    payload.status === 'Approved'
  ) {
    if (isArgentineDriverLicenseDecision(resolvedDecision)) {
      updates.countryCode = 'AR';
      updates.driverLicenseIssuerCountry = 'AR';
      updates.driverLicenseNumber = extracted.licenseNumber;
      updates.driverLicenseCategory = extracted.licenseCategory;
      updates.driverLicenseExpiresAt = extracted.expiresAt ? new Date(extracted.expiresAt) : null;
      updates.driverLicenseVerifiedAt = new Date();
    }
  }

  await db.update(users).set(updates).where(eq(users.id, existing[0].userId));

  await db.insert(verificationEvents).values({
    verificationSessionId: existing[0].id,
    providerStatus: payload.status,
    webhookType: payload.webhook_type,
    payload: payload,
    signatureVerified,
  });

  return {
    processed: true,
    sessionId: payload.session_id,
  };
}
