import { Elysia, t } from 'elysia';

import {
  computeCanDrive,
  createKycSession,
  getLatestKycStatus,
  processDiditWebhook,
  startDriverBackgroundCheck,
  startVerification,
  submitManualDriverLicense,
  validateDiditWebhookSignature,
} from './service';
import { env } from '../../config/env';
import {
  captureApiEvent,
  captureApiException,
  getApiBooleanFeatureFlag,
} from '../../lib/analytics';
import { auth } from '../auth/better-auth';

async function resolveSessionUserId(request: Request): Promise<string | null> {
  const session = await auth.api.getSession({ headers: request.headers });
  return session?.user.id ?? null;
}

export const verificationRoutes = new Elysia({ prefix: '/verification' })
  .post(
    '/start',
    async ({ body, request, status }) => {
      const actorUserId = await resolveSessionUserId(request);

      if (!actorUserId) {
        return status(401, {
          message: 'Unauthorized',
        });
      }

      if (actorUserId !== body.userId) {
        return status(403, {
          message: 'You can only start verification for your own user account',
        });
      }

      const verificationEnabled = await getApiBooleanFeatureFlag('enableDiditKycFlow', body.userId);

      if (!verificationEnabled) {
        return status(503, {
          message: 'Didit KYC flow is temporarily disabled',
        });
      }

      try {
        // Branches onboarding verification by declared AR driver-license availability.
        const created = await startVerification({
          userId: body.userId,
          consentAccepted: body.consentAccepted,
          consentVersion: body.consentVersion,
          hasArgentineDriversLicense: body.hasArgentineDriversLicense,
          identityDocumentPreference: body.identityDocumentPreference,
          callbackUrl: body.callbackUrl,
          language: body.language,
        });

        captureApiEvent({
          distinctId: body.userId,
          event: 'verification started',
          properties: {
            provider: 'didit',
            purpose: created.purpose,
            hasArgentineDriversLicense: body.hasArgentineDriversLicense,
          },
          sendFeatureFlags: true,
        });

        return created;
      } catch (error) {
        console.error('[verification/start] failed', {
          userId: body.userId,
          hasArgentineDriversLicense: body.hasArgentineDriversLicense,
          message: error instanceof Error ? error.message : String(error),
        });

        captureApiException(error, body.userId, {
          route: '/verification/start',
          provider: 'didit',
        });

        return status(400, {
          message: error instanceof Error ? error.message : 'Could not start verification',
        });
      }
    },
    {
      body: t.Object({
        userId: t.String({ format: 'uuid' }),
        consentAccepted: t.Literal(true),
        consentVersion: t.String({ minLength: 1 }),
        hasArgentineDriversLicense: t.Boolean(),
        identityDocumentPreference: t.Optional(
          t.Union([t.Literal('dni_selfie'), t.Literal('passport')]),
        ),
        callbackUrl: t.Optional(t.String({ format: 'uri' })),
        language: t.Optional(t.String()),
      }),
    },
  )
  .post(
    '/kyc/sessions',
    async ({ body, request, status }) => {
      const actorUserId = await resolveSessionUserId(request);

      if (!actorUserId) {
        return status(401, {
          message: 'Unauthorized',
        });
      }

      if (actorUserId !== body.userId) {
        return status(403, {
          message: 'You can only create a KYC session for your own user account',
        });
      }

      const kycEnabled = await getApiBooleanFeatureFlag('enableDiditKycFlow', body.userId);

      if (!kycEnabled) {
        return status(503, {
          message: 'Didit KYC flow is temporarily disabled',
        });
      }

      try {
        const created = await createKycSession({
          userId: body.userId,
          consentAccepted: body.consentAccepted,
          consentVersion: body.consentVersion,
          callbackUrl: body.callbackUrl,
          language: body.language,
        });

        captureApiEvent({
          distinctId: body.userId,
          event: 'kyc session created',
          properties: {
            provider: 'didit',
          },
          sendFeatureFlags: true,
        });

        return created;
      } catch (error) {
        console.error('[verification/kyc/sessions] failed', {
          userId: body.userId,
          message: error instanceof Error ? error.message : String(error),
        });

        captureApiException(error, body.userId, {
          route: '/verification/kyc/sessions',
          provider: 'didit',
        });

        return status(400, {
          message: error instanceof Error ? error.message : 'Could not create KYC session',
        });
      }
    },
    {
      body: t.Object({
        userId: t.String({ format: 'uuid' }),
        consentAccepted: t.Literal(true),
        consentVersion: t.String({ minLength: 1 }),
        callbackUrl: t.Optional(t.String({ format: 'uri' })),
        language: t.Optional(t.String()),
      }),
    },
  )
  .get(
    '/kyc/status/:userId',
    async ({ params, request, status }) => {
      const actorUserId = await resolveSessionUserId(request);

      if (!actorUserId) {
        return status(401, {
          message: 'Unauthorized',
        });
      }

      if (actorUserId !== params.userId) {
        return status(403, {
          message: 'You can only check KYC status for your own user account',
        });
      }

      try {
        const latestStatus = await getLatestKycStatus(params.userId);

        captureApiEvent({
          distinctId: params.userId,
          event: 'kyc status checked',
          properties: {
            provider: 'didit',
            localStatus: latestStatus.localStatus,
          },
        });

        return latestStatus;
      } catch (error) {
        captureApiException(error, params.userId, {
          route: '/verification/kyc/status/:userId',
          provider: 'didit',
        });

        return status(404, {
          message: error instanceof Error ? error.message : 'Could not load KYC status',
        });
      }
    },
    {
      params: t.Object({
        userId: t.String({ format: 'uuid' }),
      }),
    },
  )
  .post(
    '/driver-background/start',
    async ({ body, request, status }) => {
      const actorUserId = await resolveSessionUserId(request);

      if (!actorUserId) {
        return status(401, {
          message: 'Unauthorized',
        });
      }

      if (actorUserId !== body.userId) {
        return status(403, {
          message: 'You can only start verification for your own user account',
        });
      }

      const verificationEnabled = await getApiBooleanFeatureFlag('enableDiditKycFlow', body.userId);

      if (!verificationEnabled) {
        return status(503, {
          message: 'Didit KYC flow is temporarily disabled',
        });
      }

      try {
        const created = await startDriverBackgroundCheck({
          userId: body.userId,
          consentAccepted: body.consentAccepted,
          consentVersion: body.consentVersion,
          callbackUrl: body.callbackUrl,
          language: body.language,
        });

        captureApiEvent({
          distinctId: body.userId,
          event: 'verification started',
          properties: {
            provider: 'didit',
            purpose: created.purpose,
          },
          sendFeatureFlags: true,
        });

        return created;
      } catch (error) {
        console.error('[verification/driver-background/start] failed', {
          userId: body.userId,
          message: error instanceof Error ? error.message : String(error),
        });

        captureApiException(error, body.userId, {
          route: '/verification/driver-background/start',
          provider: 'didit',
        });

        return status(400, {
          message:
            error instanceof Error ? error.message : 'Could not start background verification',
        });
      }
    },
    {
      body: t.Object({
        userId: t.String({ format: 'uuid' }),
        consentAccepted: t.Literal(true),
        consentVersion: t.String({ minLength: 1 }),
        callbackUrl: t.Optional(t.String({ format: 'uri' })),
        language: t.Optional(t.String()),
      }),
    },
  )
  .post(
    '/driver-license/manual',
    async ({ body, request, status }) => {
      const actorUserId = await resolveSessionUserId(request);

      if (!actorUserId) {
        return status(401, {
          message: 'Unauthorized',
        });
      }

      if (actorUserId !== body.userId) {
        return status(403, {
          message: 'You can only submit manual verification for your own user account',
        });
      }

      try {
        const submitted = await submitManualDriverLicense({
          userId: body.userId,
          issuingCountry: body.issuingCountry,
          licenseNumber: body.licenseNumber,
          licenseCategory: body.licenseCategory,
          expiresAt: body.expiresAt,
          frontEvidenceUrl: body.frontEvidenceUrl,
          backEvidenceUrl: body.backEvidenceUrl,
          selfieEvidenceUrl: body.selfieEvidenceUrl,
          notes: body.notes,
        });

        captureApiEvent({
          distinctId: body.userId,
          event: 'manual driver license submitted',
          properties: {
            status: submitted.status,
            canDrive: submitted.canDrive,
          },
        });

        return submitted;
      } catch (error) {
        captureApiException(error, body.userId, {
          route: '/verification/driver-license/manual',
        });

        return status(400, {
          message:
            error instanceof Error
              ? error.message
              : 'Could not submit manual driver license verification',
        });
      }
    },
    {
      body: t.Object({
        userId: t.String({ format: 'uuid' }),
        issuingCountry: t.String({ minLength: 2, maxLength: 2 }),
        licenseNumber: t.String({ minLength: 1 }),
        licenseCategory: t.Optional(t.String({ minLength: 1, maxLength: 32 })),
        expiresAt: t.Optional(t.String()),
        frontEvidenceUrl: t.String({ format: 'uri' }),
        backEvidenceUrl: t.Optional(t.String({ format: 'uri' })),
        selfieEvidenceUrl: t.Optional(t.String({ format: 'uri' })),
        notes: t.Optional(t.String({ maxLength: 500 })),
      }),
    },
  )
  .get(
    '/can-drive/:userId',
    async ({ params, request, status }) => {
      const actorUserId = await resolveSessionUserId(request);

      if (!actorUserId) {
        return status(401, {
          message: 'Unauthorized',
        });
      }

      if (actorUserId !== params.userId) {
        return status(403, {
          message: 'You can only check driver eligibility for your own user account',
        });
      }

      try {
        const canDrive = await computeCanDrive(params.userId);
        return canDrive;
      } catch (error) {
        captureApiException(error, params.userId, {
          route: '/verification/can-drive/:userId',
        });

        return status(400, {
          message: error instanceof Error ? error.message : 'Could not compute driver eligibility',
        });
      }
    },
    {
      params: t.Object({
        userId: t.String({ format: 'uuid' }),
      }),
    },
  )
  .get('/kyc/callback', ({ query }) => {
    return {
      ok: true,
      provider: 'didit',
      verificationSessionId: query.verificationSessionId ?? null,
      status: query.status ?? null,
    };
  })
  .post('/kyc/webhooks/didit', async ({ request, headers, status }) => {
    const rawBody = await request.text();
    let payload: unknown;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return status(400, {
        ok: false,
        message: 'Invalid JSON body',
      });
    }

    const signatureV2 = headers['x-signature-v2'];
    const signatureSimple = headers['x-signature-simple'];
    const signature = headers['x-signature'];
    const timestamp = headers['x-timestamp'];

    const verified = validateDiditWebhookSignature({
      webhookSecret: env.DIDIT_WEBHOOK_SECRET,
      webhookSecretFallback: env.DIDIT_WEBHOOK_SECRET_FALLBACK,
      signatureV2: typeof signatureV2 === 'string' ? signatureV2 : undefined,
      signatureSimple: typeof signatureSimple === 'string' ? signatureSimple : undefined,
      signature: typeof signature === 'string' ? signature : undefined,
      timestampHeader: typeof timestamp === 'string' ? timestamp : undefined,
      rawBody,
      payload,
    });

    if (!verified) {
      const isTestWebhook = headers['x-didit-test-webhook'] === 'true';
      console.error('[DiditWebhook] Signature verification failed', {
        hasV2: Boolean(signatureV2),
        hasSimple: Boolean(signatureSimple),
        hasOriginal: Boolean(signature),
        timestamp,
        isTestWebhook,
        bodyLength: rawBody.length,
        secretPrefix: env.DIDIT_WEBHOOK_SECRET
          ? `${env.DIDIT_WEBHOOK_SECRET.slice(0, 4)}...`
          : 'missing',
      });

      captureApiEvent({
        distinctId: 'verification-webhook-didit',
        event: 'kyc webhook rejected',
        properties: {
          provider: 'didit',
          signatureVerified: false,
          isTestWebhook,
        },
      });

      return status(401, {
        ok: false,
        message: 'Invalid Didit webhook signature',
      });
    }

    const isTestWebhook = headers['x-didit-test-webhook'] === 'true';

    try {
      const result = await processDiditWebhook(payload, verified);

      captureApiEvent({
        distinctId: 'verification-webhook-didit',
        event: 'kyc webhook processed',
        properties: {
          provider: 'didit',
          signatureVerified: true,
          isTestWebhook,
        },
      });

      return {
        ok: true,
        ...result,
      };
    } catch (error) {
      captureApiException(error, 'verification-webhook-didit', {
        route: '/verification/kyc/webhooks/didit',
        provider: 'didit',
      });

      const errorMessage =
        error instanceof Error ? error.message : 'Could not process Didit webhook';

      if (
        isTestWebhook &&
        typeof errorMessage === 'string' &&
        errorMessage.includes('Verification session not found')
      ) {
        return {
          ok: true,
          processed: false,
          sessionId: (payload as Record<string, string>)?.session_id ?? '',
          message: 'Test webhook acknowledged; verification session not found locally',
        };
      }

      return status(400, {
        ok: false,
        message: errorMessage,
      });
    }
  });
