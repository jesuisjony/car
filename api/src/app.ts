import { cors } from '@elysiajs/cors';
import { swagger } from '@elysiajs/swagger';
import { Elysia } from 'elysia';

import { env } from './config/env';
import { captureApiException } from './lib/analytics';
import { sql } from './lib/db';
import { authRoutes } from './modules/auth/routes';
import { betterAuthPlugin } from './modules/auth/plugin';
import { healthRoutes } from './modules/health/routes';
import { dlocalWebhooksRoutes, paymentsRoutes } from './modules/payments/routes';
import { ridesRoutes } from './modules/rides/routes';
import { carCatalogRoutes } from './modules/car-catalog/routes';
import { verificationRoutes } from './modules/verification/routes';
import { registerWebSocket } from './modules/ws/register';
import { chatRoutes } from './modules/chat/routes';
import { notificationsRoutes } from './modules/notifications/routes';
import { waitlistRoutes } from './modules/waitlist/routes';

type CreateApiAppOptions = {
  bootstrapDatabase?: boolean;
};

export async function createApiApp(options?: CreateApiAppOptions): Promise<Elysia> {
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
    .use(betterAuthPlugin)
    .use(healthRoutes)
    .use(authRoutes)
    .use(ridesRoutes)
    .use(carCatalogRoutes)
    .use(dlocalWebhooksRoutes)
    .use(paymentsRoutes)
    .use(verificationRoutes)
    .use(chatRoutes)
    .use(notificationsRoutes)
    .use(waitlistRoutes)
    .onError(({ code, error, request }) => {
      const path = new URL(request.url).pathname;

      captureApiException(error, 'api-system', {
        code,
        method: request.method,
        path,
      });
    });

  registerWebSocket(app);

  if (bootstrapDatabase) {
    await sql`CREATE EXTENSION IF NOT EXISTS postgis`;
  }

  return app;
}
