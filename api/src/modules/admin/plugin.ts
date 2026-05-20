import Adapter, { Database, Resource } from '@adminjs/sql';
import AdminJS, { type CurrentAdmin } from 'adminjs';
import { Elysia } from 'elysia';

import { env } from '../../config/env';
import { AdminComponents, adminComponentLoader } from './component-loader';
import { buildAdminDashboardData } from './dashboard';
import { buildAdminAssets, buildAdminRoutes } from './router';
import { buildAdminResources } from './resources';
import {
  AdminAccessError,
  type AdminUser,
  getAdminRootPath,
  getAllowedAdminRoles,
  resolveAdminUser,
} from './auth';

const adminRootPath = getAdminRootPath(env.ADMIN_ROOT_PATH);
const allowedRoles = getAllowedAdminRoles(env.ADMIN_ALLOWED_ROLES);

type AdminRouterShape = {
  assets: unknown[];
  routes: unknown[];
};

let isAdapterRegistered = false;
let adminInstancePromise: Promise<AdminJS> | null = null;

function getDatabaseName(): string {
  try {
    const url = new URL(env.DATABASE_URL);
    return url.pathname.replace(/^\/+/, '') || 'car';
  } catch {
    return 'car';
  }
}

function registerAdminAdapter(): void {
  if (isAdapterRegistered) {
    return;
  }

  AdminJS.registerAdapter({ Database, Resource });
  isAdapterRegistered = true;
}

function toCurrentAdmin(adminUser: AdminUser): CurrentAdmin {
  return {
    email: adminUser.email,
    id: adminUser.id,
    title: adminUser.roles.join(', '),
    fullName: adminUser.fullName,
    roles: adminUser.roles,
  };
}

async function getAdminInstance(): Promise<AdminJS> {
  if (!adminInstancePromise) {
    adminInstancePromise = (async () => {
      registerAdminAdapter();

      const database = await new Adapter('postgresql', {
        connectionString: env.DATABASE_URL,
        database: getDatabaseName(),
      }).init();

      const admin = new AdminJS({
        rootPath: adminRootPath,
        componentLoader: adminComponentLoader,
        branding: {
          companyName: 'Car Operations',
          withMadeWithLove: false,
        },
        resources: buildAdminResources(database),
        dashboard: {
          component: AdminComponents.Dashboard,
          handler: buildAdminDashboardData,
        },
      });

      await admin.initialize();
      await admin.watch();

      return admin;
    })();
  }

  return adminInstancePromise;
}

async function buildAdminRouter(): Promise<Elysia> {
  const admin = await getAdminInstance();
  const adminRouter = (AdminJS as unknown as { Router: AdminRouterShape }).Router;

  const router = new Elysia({ name: 'admin-router', prefix: admin.options.rootPath })
    .derive(async ({ request }) => {
      try {
        const adminUser = await resolveAdminUser({
          headers: request.headers,
          allowedRoles,
        });

        return {
          adminAccessError: null as AdminAccessError | null,
          currentAdmin: toCurrentAdmin(adminUser),
        };
      } catch (error) {
        return {
          adminAccessError: error instanceof AdminAccessError ? error : null,
          currentAdmin: undefined,
        };
      }
    })
    .onBeforeHandle(({ adminAccessError, currentAdmin, status }) => {
      if (!currentAdmin) {
        return status(adminAccessError?.statusCode ?? 401, {
          message: adminAccessError?.message ?? 'Unauthorized',
          rootPath: adminRootPath,
        });
      }
    });

  buildAdminAssets(router, admin, adminRouter);
  buildAdminRoutes(router, admin, adminRouter, ({ currentAdmin }) => currentAdmin);

  return router;
}

async function createAdminRoutes(): Promise<Elysia> {
  const adminRouter = await buildAdminRouter();

  return new Elysia({ name: 'admin-routes' })
    .get(`${adminRootPath}/health`, async () => {
      const admin = await getAdminInstance();

      return {
        enabled: true,
        resourceCount: admin.resources.length,
        rootPath: adminRootPath,
        service: 'admin-api',
        status: 'ready',
      };
    })
    .get(`${adminRootPath}/session`, async ({ request, status }) => {
      try {
        const adminUser = await resolveAdminUser({
          headers: request.headers,
          allowedRoles,
        });

        return {
          adminUser,
          rootPath: adminRootPath,
        };
      } catch (error) {
        if (error instanceof AdminAccessError) {
          return status(error.statusCode, {
            message: error.message,
            rootPath: adminRootPath,
          });
        }

        throw error;
      }
    })
    .use(adminRouter);
}

export const adminRoutes = env.ADMIN_ENABLED
  ? await createAdminRoutes()
  : new Elysia({ name: 'admin-routes-disabled' });
