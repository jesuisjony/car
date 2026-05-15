import { Elysia, t } from 'elysia';

import { captureApiEvent, captureApiException, getApiAnalyticsContext } from '../../lib/analytics';
import { WaitlistServiceError, getWaitlistService } from './service';

const WAITLIST_RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const WAITLIST_MAX_ATTEMPTS_PER_WINDOW = 5;
const waitlistRateLimitStore = new Map<string, number[]>();

function getClientIp(request: Request): string {
  const forwardedFor =
    request.headers.get('cf-connecting-ip') ?? request.headers.get('x-forwarded-for');
  const firstForwardedIp = forwardedFor?.split(',')[0]?.trim();

  return firstForwardedIp || request.headers.get('x-real-ip') || 'unknown-ip';
}

function pushWaitlistAttempt(identifier: string): boolean {
  const now = Date.now();
  const current = waitlistRateLimitStore.get(identifier) ?? [];
  const validWindow = current.filter((value) => now - value < WAITLIST_RATE_LIMIT_WINDOW_MS);

  if (validWindow.length >= WAITLIST_MAX_ATTEMPTS_PER_WINDOW) {
    waitlistRateLimitStore.set(identifier, validWindow);
    return false;
  }

  validWindow.push(now);
  waitlistRateLimitStore.set(identifier, validWindow);
  return true;
}

function toHttpError(
  status: (code: number, response: unknown) => unknown,
  error: unknown,
): unknown {
  if (error instanceof WaitlistServiceError) {
    return status(error.statusCode, {
      message: error.message,
      code: error.code,
    });
  }

  return status(500, {
    message: error instanceof Error ? error.message : 'Unexpected waitlist error',
    code: 'WAITLIST_UNKNOWN_ERROR',
  });
}

export const waitlistRoutes = new Elysia({ prefix: '/api/waitlist' }).post(
  '/signup',
  async ({ body, request, status }) => {
    const analyticsContext = getApiAnalyticsContext(request, 'waitlist-anonymous');

    try {
      const email =
        typeof body.email === 'string' ? body.email.toLowerCase().trim() : 'unknown-email';
      const rateLimitKey = `${getClientIp(request)}:${email}`;

      if (!pushWaitlistAttempt(rateLimitKey)) {
        captureApiEvent({
          ...analyticsContext,
          event: 'waitlist signup rate limited',
          properties: {
            source: body.source ?? 'waitlist',
          },
        });

        return status(429, {
          message: 'Too many waitlist attempts, please try again later',
          code: 'WAITLIST_RATE_LIMITED',
        });
      }

      const service = getWaitlistService();
      const result = await service.signup(body);

      captureApiEvent({
        ...analyticsContext,
        event: 'waitlist lead submitted',
        properties: {
          source: body.source ?? 'waitlist',
          hasCity: Boolean(body.city),
          hasPhone: Boolean(body.phone),
          hasName: Boolean(body.name),
        },
      });

      return {
        ok: true,
        ...result,
      };
    } catch (error) {
      captureApiException(
        error,
        analyticsContext.distinctId,
        {
          route: '/api/waitlist/signup',
          source: body.source ?? 'waitlist',
        },
        analyticsContext.sessionId,
      );

      return toHttpError(status, error);
    }
  },
  {
    body: t.Object({
      source: t.Optional(t.Union([t.Literal('waitlist'), t.Literal('contact')])),
      name: t.Optional(t.String({ minLength: 2, maxLength: 120 })),
      email: t.String({ minLength: 3, maxLength: 320 }),
      phone: t.Optional(t.String({ minLength: 6, maxLength: 40 })),
      city: t.Optional(t.String({ minLength: 2, maxLength: 80 })),
      companyWebsite: t.Optional(t.String({ maxLength: 0 })),
    }),
  },
);
