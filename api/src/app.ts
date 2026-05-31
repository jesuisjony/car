import { cors } from '@elysiajs/cors';
import { swagger } from '@elysiajs/swagger';
import { Elysia } from 'elysia';

import { env } from './config/env';
import {
  captureApiException,
  getApiAnalyticsContext,
  getApiRequestProperties,
} from './lib/analytics';
import { ensureDatabaseMigrated } from './lib/db-migrate';
import { sql } from './lib/db';
import { logger } from './lib/logger';
import { toErrorResponse } from './lib/http-error';
import { getOrCreateRequestId, setRequestIdHeader } from './lib/request-context';
import { createAdminPlugin } from './modules/admin/plugin';
import { authRoutes } from './modules/auth/routes';
import { betterAuthPlugin } from './modules/auth/plugin';
import { healthRoutes } from './modules/health/routes';
import { dlocalWebhooksRoutes, paymentsRoutes } from './modules/payments/routes';
import { busRoutes } from './modules/bus/routes';
import { carCatalogRoutes } from './modules/car-catalog/routes';
import { verificationRoutes } from './modules/verification/routes';
import { registerWebSocket } from './modules/ws/register';
import { chatRoutes } from './modules/chat/routes';
import { notificationsRoutes } from './modules/notifications/routes';
import { waitlistRoutes } from './modules/waitlist/routes';
import { usersRoutes } from './modules/users/routes';
import { driverRoutes } from './modules/driver/routes';
import { tripsRoutes } from './modules/trips/routes';
import { chatwootWebhooksRoutes, supportRoutes } from './modules/support/routes';
import { citiesRoutes } from './modules/cities/routes';
import { ensureDemoAuthUsersSeeded } from './modules/auth/demo-seed';
import { ensureDemoTripsSeeded } from './modules/trips/demo-seed';

type CreateApiAppOptions = {
  bootstrapDatabase?: boolean;
};

const requestStartTimes = new WeakMap<Request, number>();
const isRequestLoggingEnabled = env.NODE_ENV !== 'test';

function getPath(request: Request): string {
  return new URL(request.url).pathname;
}

function shouldSkipRequestLog(path: string): boolean {
  return path === '/health' || path === '/docs' || path.startsWith('/docs/');
}

function toStatusCode(status: number | string | undefined): number {
  if (typeof status === 'number') {
    return status;
  }

  if (typeof status === 'string') {
    const parsed = Number(status);

    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return 200;
}

function getRequestDurationMs(request: Request): number {
  const startedAt = requestStartTimes.get(request);
  requestStartTimes.delete(request);

  if (startedAt === undefined) {
    return 0;
  }

  return performance.now() - startedAt;
}

function logRequestComplete(input: {
  request: Request;
  path: string;
  statusCode: number;
  durationMs: number;
  requestId: string;
}): void {
  logger.info('request complete', {
    method: input.request.method,
    path: input.path,
    statusCode: input.statusCode,
    durationMs: Number(input.durationMs.toFixed(1)),
    requestId: input.requestId,
  });
}

function logRequestError(input: {
  request: Request;
  path: string;
  code: string;
  error: unknown;
  durationMs: number;
  requestId: string;
}): void {
  const message = input.error instanceof Error ? input.error.message : String(input.error);
  logger.error('request error', {
    method: input.request.method,
    path: input.path,
    code: input.code,
    durationMs: Number(input.durationMs.toFixed(1)),
    requestId: input.requestId,
    error: message,
  });
}

export async function createApiApp(options?: CreateApiAppOptions) {
  const bootstrapDatabase = options?.bootstrapDatabase ?? true;

  const app = new Elysia()
    .use(
      cors({
        origin: env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
      }),
    )
    .use(
      swagger({
        path: '/docs',
        documentation: {
          info: {
            title: 'Car API',
            version: '0.1.0',
            description:
              'Long-distance carpool API focused on Argentina, using Elysia, Drizzle, PostGIS, and integration adapters.',
          },
        },
      }),
    )
    .get('/', () => ({
      service: 'car-api',
      status: 'online',
      docs: '/docs',
    }))
    .onRequest(({ request }) => {
      const requestId = getOrCreateRequestId(request);
      setRequestIdHeader(request.headers, requestId);

      if (!isRequestLoggingEnabled) {
        return;
      }

      const path = getPath(request);

      if (shouldSkipRequestLog(path)) {
        return;
      }

      requestStartTimes.set(request, performance.now());
    })
    .onAfterHandle(({ request, set }) => {
      const requestId = getOrCreateRequestId(request);
      setRequestIdHeader(set.headers, requestId);

      if (!isRequestLoggingEnabled) {
        return;
      }

      const path = getPath(request);

      if (shouldSkipRequestLog(path)) {
        return;
      }

      logRequestComplete({
        request,
        path,
        statusCode: toStatusCode(set.status),
        durationMs: getRequestDurationMs(request),
        requestId,
      });
    })
    .use(betterAuthPlugin)
    .use(healthRoutes)
    .use(authRoutes)
    .use(busRoutes)
    .use(carCatalogRoutes)
    .use(dlocalWebhooksRoutes)
    .use(paymentsRoutes)
    .use(verificationRoutes)
    .use(chatRoutes)
    .use(notificationsRoutes)
    .use(waitlistRoutes)
    .use(usersRoutes)
    .use(driverRoutes)
    .use(citiesRoutes)
    .use(tripsRoutes)
    .use(supportRoutes)
    .use(chatwootWebhooksRoutes)
    .onError(({ code, error, request, set }) => {
      const path = new URL(request.url).pathname;
      const requestId = getOrCreateRequestId(request);
      set.headers['x-request-id'] = requestId;
      const shouldSkipLog = shouldSkipRequestLog(path);
      const durationMs = getRequestDurationMs(request);

      if (!shouldSkipLog) {
        logRequestError({
          request,
          path,
          code: String(code),
          error,
          durationMs,
          requestId,
        });
      }

      const analyticsContext = getApiAnalyticsContext(request, 'api-system');

      captureApiException(
        error,
        analyticsContext.distinctId,
        {
          code,
          method: request.method,
          path,
          ...getApiRequestProperties(request),
        },
        analyticsContext.sessionId,
      );

      const { statusCode, body } = toErrorResponse(error, requestId);
      set.status = statusCode;
      return body;
    });

  registerWebSocket(app);

  if (bootstrapDatabase) {
    await sql`CREATE EXTENSION IF NOT EXISTS postgis`;
    await ensureDatabaseMigrated();
    await ensureDemoAuthUsersSeeded();
    await ensureDemoTripsSeeded();
  }

  app.use(await createAdminPlugin());

  return app;
}
