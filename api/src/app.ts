import { cors } from '@elysiajs/cors';
import { swagger } from '@elysiajs/swagger';
import { Elysia } from 'elysia';

import { env } from './config/env';
import { captureApiException, getApiAnalyticsContext } from './lib/analytics';
import { ensureDatabaseMigrated } from './lib/db-migrate';
import { sql } from './lib/db';
import { createAdminPlugin } from './modules/admin/plugin';
import { authRoutes } from './modules/auth/routes';
import { betterAuthPlugin } from './modules/auth/plugin';
import { healthRoutes } from './modules/health/routes';
import { dlocalWebhooksRoutes, paymentsRoutes } from './modules/payments/routes';
import { ridesRoutes } from './modules/rides/routes';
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
const isRequestLoggingEnabled = env.NODE_ENV === 'development';
const isColorEnabled = process.stdout.isTTY;

const ansi = {
  reset: '\u001b[0m',
  dim: '\u001b[2m',
  cyan: '\u001b[36m',
  green: '\u001b[32m',
  yellow: '\u001b[33m',
  red: '\u001b[31m',
} as const;

function colorize(text: string, color: string): string {
  if (!isColorEnabled) {
    return text;
  }

  return `${color}${text}${ansi.reset}`;
}

function getStatusColor(statusCode: number): string {
  if (statusCode >= 500) {
    return ansi.red;
  }

  if (statusCode >= 400) {
    return ansi.yellow;
  }

  return ansi.green;
}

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
      if (!isRequestLoggingEnabled) {
        return;
      }

      const path = getPath(request);

      if (shouldSkipRequestLog(path)) {
        return;
      }

      const startedAt = requestStartTimes.get(request);
      requestStartTimes.delete(request);

      const durationMs = startedAt === undefined ? 0 : performance.now() - startedAt;
      const statusCode = toStatusCode(set.status);

      const methodLabel = colorize(request.method, ansi.cyan);
      const statusLabel = colorize(String(statusCode), getStatusColor(statusCode));
      const durationLabel = colorize(`${durationMs.toFixed(1)}ms`, ansi.dim);

      console.log(`${methodLabel} ${path} ${statusLabel} ${durationLabel}`);
    })
    .use(betterAuthPlugin)
    .use(healthRoutes)
    .use(authRoutes)
    .use(ridesRoutes)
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
    .onError(({ code, error, request }) => {
      const path = new URL(request.url).pathname;

      requestStartTimes.delete(request);

      if (isRequestLoggingEnabled && !shouldSkipRequestLog(path)) {
        const message = error instanceof Error ? error.message : String(error);
        const codeLabel = colorize(String(code), ansi.red);
        console.error(`${colorize(request.method, ansi.cyan)} ${path} ${codeLabel} ${message}`);
      }

      const analyticsContext = getApiAnalyticsContext(request, 'api-system');

      captureApiException(
        error,
        analyticsContext.distinctId,
        {
          code,
          method: request.method,
          path,
        },
        analyticsContext.sessionId,
      );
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
