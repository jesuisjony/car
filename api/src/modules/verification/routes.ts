import { Elysia, t } from 'elysia';

import {
  computeCanDrive,
  createKycSession,
  completeMercadoPagoIdentityValidation,
  DiditCapacityExceededError,
  getLatestKycStatus,
  getMercadoPagoIdentityValidationStatus,
  joinKycWaitlist,
  MercadoPagoConfigError,
  processDiditWebhook,
  startDriverBackgroundCheck,
  startMercadoPagoIdentityValidation,
  startVerification,
  submitManualDriverLicense,
  validateDiditWebhookSignature,
} from './service';
import { env } from '../../config/env';
import { captureApiEvent, captureApiException } from '../../lib/analytics';
import { consumeRateLimit } from '../../lib/rate-limit';

const MERCADO_PAGO_START_RATE_LIMIT = 5;
const MERCADO_PAGO_START_RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const MERCADO_PAGO_CALLBACK_RATE_LIMIT = 30;
const MERCADO_PAGO_CALLBACK_RATE_LIMIT_WINDOW_MS = 60 * 1000;
type CallbackLanguage = 'es-AR' | 'en-US' | 'pt-BR' | 'ru';

const mercadoPagoCallbackCopy = {
  // Keep these static OAuth callback strings aligned with app locale keys under verification.*.
  'es-AR': {
    authorizationIncompleteTitle: 'La autorización de Mercado Pago no se completó',
    authorizationIncompleteMessage:
      'Podés cerrar esta ventana y volver a la app para intentar de nuevo.',
    completedTitle: 'Verificación con Mercado Pago completada',
    finishedTitle: 'Verificación con Mercado Pago finalizada',
    finishedMessage: 'Podés cerrar esta ventana y volver a la app.',
    rateLimitedTitle: 'Demasiados intentos de verificación',
    rateLimitedMessage:
      'Podés cerrar esta ventana, volver a la app e intentar de nuevo en un minuto.',
    attemptLabel: 'Intento',
  },
  'en-US': {
    authorizationIncompleteTitle: 'Mercado Pago authorization was not completed',
    authorizationIncompleteMessage: 'You can close this window and return to the app to try again.',
    completedTitle: 'Mercado Pago verification completed',
    finishedTitle: 'Mercado Pago verification finished',
    finishedMessage: 'You can close this window and return to the app.',
    rateLimitedTitle: 'Too many verification attempts',
    rateLimitedMessage: 'You can close this window, return to the app, and try again in a minute.',
    attemptLabel: 'Attempt',
  },
  'pt-BR': {
    authorizationIncompleteTitle: 'A autorização do Mercado Pago não foi concluída',
    authorizationIncompleteMessage:
      'Você pode fechar esta janela e voltar ao app para tentar novamente.',
    completedTitle: 'Verificação com Mercado Pago concluída',
    finishedTitle: 'Verificação com Mercado Pago finalizada',
    finishedMessage: 'Você pode fechar esta janela e voltar ao app.',
    rateLimitedTitle: 'Muitas tentativas de verificação',
    rateLimitedMessage:
      'Você pode fechar esta janela, voltar ao app e tentar de novo em um minuto.',
    attemptLabel: 'Tentativa',
  },
  ru: {
    authorizationIncompleteTitle: 'Авторизация Mercado Pago не завершена',
    authorizationIncompleteMessage:
      'Можно закрыть это окно и вернуться в приложение, чтобы попробовать снова.',
    completedTitle: 'Проверка через Mercado Pago завершена',
    finishedTitle: 'Проверка через Mercado Pago закончена',
    finishedMessage: 'Можно закрыть это окно и вернуться в приложение.',
    rateLimitedTitle: 'Слишком много попыток проверки',
    rateLimitedMessage:
      'Закройте это окно, вернитесь в приложение и попробуйте снова через минуту.',
    attemptLabel: 'Попытка',
  },
} as const;

import { getSessionUserFromRequest } from '../auth/session';

function getClientIp(request: Request): string {
  const forwardedFor =
    request.headers.get('cf-connecting-ip') ?? request.headers.get('x-forwarded-for');
  const firstForwardedIp = forwardedFor?.split(',')[0]?.trim();

  return firstForwardedIp || request.headers.get('x-real-ip') || 'unknown-ip';
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveCallbackLanguage(request: Request): CallbackLanguage {
  const accepted = request.headers.get('accept-language')?.toLowerCase() ?? '';

  if (accepted.includes('pt')) {
    return 'pt-BR';
  }

  if (accepted.includes('ru')) {
    return 'ru';
  }

  if (accepted.includes('en')) {
    return 'en-US';
  }

  return 'es-AR';
}

function renderMercadoPagoCallbackPage(input: {
  title: string;
  message: string;
  ok: boolean;
  language: CallbackLanguage;
  attemptLabel: string;
  attemptId?: string;
  statusCode?: number;
}): Response {
  const statusCode = input.statusCode ?? (input.ok ? 200 : 400);
  const title = escapeHtml(input.title);
  const message = escapeHtml(input.message);
  const attemptId = input.attemptId ? escapeHtml(input.attemptId) : null;
  const html = `<!doctype html>
<html lang="${escapeHtml(input.language)}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title}</title>
    <style>
      body { margin: 0; font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #fbf7ef; color: #111; }
      main { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 32px; box-sizing: border-box; }
      section { max-width: 460px; text-align: center; }
      h1 { margin: 0 0 12px; font-size: 24px; line-height: 1.2; }
      p { margin: 0; color: #555; font-size: 16px; line-height: 1.5; }
      small { display: block; margin-top: 18px; color: #777; word-break: break-all; }
    </style>
  </head>
  <body>
    <main>
      <section>
        <h1>${title}</h1>
        <p>${message}</p>
        ${attemptId ? `<small>${escapeHtml(input.attemptLabel)}: ${attemptId}</small>` : ''}
      </section>
    </main>
    <script>
      setTimeout(() => {
        window.close();
      }, 800);
    </script>
  </body>
</html>`;

  return new Response(html, {
    status: statusCode,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

export const verificationRoutes = new Elysia({ prefix: '/verification' })
  .post(
    '/start',
    async ({ body, request, status }) => {
      const actor = await getSessionUserFromRequest(request);
      const actorUserId = actor?.id ?? null;

      if (!actorUserId) {
        return status(401, {
          message: 'Unauthorized',
          code: 'UNAUTHORIZED',
        });
      }

      if (actorUserId !== body.userId) {
        return status(403, {
          message: 'You can only start verification for your own user account',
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

        if (error instanceof DiditCapacityExceededError) {
          captureApiEvent({
            distinctId: body.userId,
            event: 'didit capacity exceeded',
            properties: {
              provider: 'didit',
              quota: error.quota,
            },
          });

          return status(429, {
            message: error.message,
            code: 'DIDIT_CAPACITY_EXCEEDED',
            quota: error.quota,
          });
        }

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
      const actor = await getSessionUserFromRequest(request);
      const actorUserId = actor?.id ?? null;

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

        if (error instanceof DiditCapacityExceededError) {
          captureApiEvent({
            distinctId: body.userId,
            event: 'didit capacity exceeded',
            properties: {
              provider: 'didit',
              quota: error.quota,
            },
          });

          return status(429, {
            message: error.message,
            code: 'DIDIT_CAPACITY_EXCEEDED',
            quota: error.quota,
          });
        }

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
      const actor = await getSessionUserFromRequest(request);
      const actorUserId = actor?.id ?? null;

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
      const actor = await getSessionUserFromRequest(request);
      const actorUserId = actor?.id ?? null;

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

        if (error instanceof DiditCapacityExceededError) {
          captureApiEvent({
            distinctId: body.userId,
            event: 'didit capacity exceeded',
            properties: {
              provider: 'didit',
              quota: error.quota,
            },
          });

          return status(429, {
            message: error.message,
            code: 'DIDIT_CAPACITY_EXCEEDED',
            quota: error.quota,
          });
        }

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
      const actor = await getSessionUserFromRequest(request);
      const actorUserId = actor?.id ?? null;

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
  .post(
    '/mercadopago/start',
    async ({ body, request, status }) => {
      const actor = await getSessionUserFromRequest(request);
      const actorUserId = actor?.id ?? null;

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

      const rateLimit = await consumeRateLimit({
        scope: 'verification:mercadopago-start',
        identifier: `${body.userId}:${getClientIp(request)}`,
        limit: MERCADO_PAGO_START_RATE_LIMIT,
        windowMs: MERCADO_PAGO_START_RATE_LIMIT_WINDOW_MS,
      });

      if (!rateLimit.allowed) {
        return status(429, {
          message: 'Too many verification attempts, please try again later',
        });
      }

      try {
        const started = await startMercadoPagoIdentityValidation({
          userId: body.userId,
          dni: body.dni,
        });

        captureApiEvent({
          distinctId: body.userId,
          event: 'mercadopago oauth started',
          properties: {
            provider: 'mercado_pago',
            providerEnvironment: started.providerEnvironment,
          },
        });

        return started;
      } catch (error) {
        captureApiException(error, body.userId, {
          route: '/verification/mercadopago/start',
          provider: 'mercado_pago',
        });

        if (error instanceof MercadoPagoConfigError) {
          return status(500, {
            code: 'MERCADO_PAGO_NOT_CONFIGURED',
            message: 'Mercado Pago identity validation is not configured',
          });
        }

        return status(400, {
          message:
            error instanceof Error
              ? error.message
              : 'Could not start Mercado Pago identity validation',
        });
      }
    },
    {
      body: t.Object({
        userId: t.String({ format: 'uuid' }),
        dni: t.String({ minLength: 7, maxLength: 16 }),
      }),
    },
  )
  .get('/mercadopago/callback', async ({ query, request }) => {
    const language = resolveCallbackLanguage(request);
    const copy = mercadoPagoCallbackCopy[language];
    const rateLimit = await consumeRateLimit({
      scope: 'verification:mercadopago-callback',
      identifier: getClientIp(request),
      limit: MERCADO_PAGO_CALLBACK_RATE_LIMIT,
      windowMs: MERCADO_PAGO_CALLBACK_RATE_LIMIT_WINDOW_MS,
    });

    if (!rateLimit.allowed) {
      return renderMercadoPagoCallbackPage({
        ok: false,
        language,
        title: copy.rateLimitedTitle,
        message: copy.rateLimitedMessage,
        attemptLabel: copy.attemptLabel,
        statusCode: 429,
      });
    }

    const code = typeof query.code === 'string' ? query.code : null;
    const state = typeof query.state === 'string' ? query.state : null;

    if (!code || !state) {
      return renderMercadoPagoCallbackPage({
        ok: false,
        language,
        title: copy.authorizationIncompleteTitle,
        message: copy.authorizationIncompleteMessage,
        attemptLabel: copy.attemptLabel,
      });
    }

    const result = await completeMercadoPagoIdentityValidation({ code, state });

    captureApiEvent({
      distinctId: `mercadopago-identity-${result.attemptId}`,
      event: 'mercadopago identity validation completed',
      properties: {
        provider: 'mercado_pago',
        providerEnvironment: result.providerEnvironment,
        result: result.result ?? 'unknown',
      },
    });

    return renderMercadoPagoCallbackPage({
      ok: true,
      language,
      title: result.status === 'approved' ? copy.completedTitle : copy.finishedTitle,
      message: copy.finishedMessage,
      attemptLabel: copy.attemptLabel,
      attemptId: result.attemptId,
    });
  })
  .get(
    '/mercadopago/status/:attemptId',
    async ({ params, request, status }) => {
      const actor = await getSessionUserFromRequest(request);
      const actorUserId = actor?.id ?? null;

      if (!actorUserId) {
        return status(401, {
          message: 'Unauthorized',
        });
      }

      try {
        return await getMercadoPagoIdentityValidationStatus({
          userId: actorUserId,
          attemptId: params.attemptId,
        });
      } catch (error) {
        return status(404, {
          message:
            error instanceof Error
              ? error.message
              : 'Could not load Mercado Pago validation status',
        });
      }
    },
    {
      params: t.Object({
        attemptId: t.String({ format: 'uuid' }),
      }),
    },
  )
  .post(
    '/kyc-waitlist',
    async ({ body, request, status }) => {
      const actor = await getSessionUserFromRequest(request);
      const actorUserId = actor?.id ?? null;

      if (!actorUserId) {
        return status(401, {
          message: 'Unauthorized',
        });
      }

      if (actorUserId !== body.userId) {
        return status(403, {
          message: 'You can only join the KYC waitlist for your own account',
        });
      }

      try {
        const joined = await joinKycWaitlist({
          userId: body.userId,
          source: body.source ?? 'didit_capacity',
          reason: body.reason ?? 'didit_monthly_capacity',
        });

        captureApiEvent({
          distinctId: body.userId,
          event: 'kyc waitlist lead submitted',
          properties: {
            source: body.source ?? 'didit_capacity',
            reason: body.reason ?? 'didit_monthly_capacity',
            status: joined.status,
          },
        });

        return joined;
      } catch (error) {
        captureApiException(error, body.userId, {
          route: '/verification/kyc-waitlist',
        });

        return status(400, {
          message: error instanceof Error ? error.message : 'Could not join KYC waitlist',
        });
      }
    },
    {
      body: t.Object({
        userId: t.String({ format: 'uuid' }),
        source: t.Optional(
          t.Union([
            t.Literal('home_banner'),
            t.Literal('request_checkout'),
            t.Literal('offer_home'),
            t.Literal('offer_publish'),
            t.Literal('driver_profile'),
            t.Literal('didit_capacity'),
          ]),
        ),
        reason: t.Optional(t.Literal('didit_monthly_capacity')),
      }),
    },
  )
  .get(
    '/can-drive/:userId',
    async ({ params, request, status }) => {
      const actor = await getSessionUserFromRequest(request);
      const actorUserId = actor?.id ?? null;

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
