import type Adapter from '@adminjs/sql';
import type { Database, Resource } from '@adminjs/sql';
import type AdminJS from 'adminjs';
import type { CurrentAdmin } from 'adminjs';
import { Elysia } from 'elysia';

import { env } from '../../config/env';
import { loadAdminComponents } from './component-loader';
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

let isAdapterRegistered = false;
let adminInstancePromise: Promise<AdminJS> | null = null;
let adminDependenciesPromise: Promise<LoadedAdminDependencies> | null = null;

type LoadedAdminDependencies = {
  Adapter: typeof Adapter;
  AdminJS: typeof AdminJS;
  Database: typeof Database;
  Resource: typeof Resource;
  AdminComponents: Awaited<ReturnType<typeof loadAdminComponents>>['AdminComponents'];
  adminComponentLoader: Awaited<ReturnType<typeof loadAdminComponents>>['adminComponentLoader'];
};

function getDatabaseName(): string {
  try {
    const url = new URL(env.DATABASE_URL);
    return url.pathname.replace(/^\/+/, '') || 'car';
  } catch {
    return 'car';
  }
}

async function loadAdminDependencies(): Promise<LoadedAdminDependencies> {
  if (!adminDependenciesPromise) {
    adminDependenciesPromise = Promise.all([
      import('@adminjs/sql'),
      import('adminjs'),
      loadAdminComponents(),
    ]).then(([sqlModule, adminjsModule, components]) => ({
      Adapter: sqlModule.default,
      AdminJS: adminjsModule.default,
      Database: sqlModule.Database,
      Resource: sqlModule.Resource,
      AdminComponents: components.AdminComponents,
      adminComponentLoader: components.adminComponentLoader,
    }));
  }

  return adminDependenciesPromise;
}

function registerAdminAdapter(
  dependencies: Pick<LoadedAdminDependencies, 'AdminJS' | 'Database' | 'Resource'>,
): void {
  if (isAdapterRegistered) {
    return;
  }

  dependencies.AdminJS.registerAdapter({
    Database: dependencies.Database,
    Resource: dependencies.Resource,
  });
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
      const dependencies = await loadAdminDependencies();

      registerAdminAdapter(dependencies);

      const database = await new dependencies.Adapter('postgresql', {
        connectionString: env.DATABASE_URL,
        database: getDatabaseName(),
      }).init();

      const admin = new dependencies.AdminJS({
        rootPath: adminRootPath,
        componentLoader: dependencies.adminComponentLoader,
        branding: {
          companyName: 'Car Operations',
          withMadeWithLove: false,
        },
        resources: buildAdminResources(database),
        dashboard: {
          component: dependencies.AdminComponents.Dashboard,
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

async function buildAdminRouter() {
  const admin = await getAdminInstance();
  const { Router: adminRouter } = await import('adminjs');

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
  buildAdminRoutes(
    router,
    admin,
    adminRouter,
    (ctx) => (ctx as { currentAdmin?: CurrentAdmin }).currentAdmin,
  );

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

function createUnavailableAdminRoutes(message: string): Elysia {
  const payload = {
    enabled: false,
    error: message,
    rootPath: adminRootPath,
    service: 'admin-api',
    status: 'unavailable' as const,
  };

  return new Elysia({ name: 'admin-routes-unavailable' })
    .get(`${adminRootPath}/health`, ({ status }) => status(503, payload))
    .get(`${adminRootPath}/session`, ({ status }) => status(503, payload))
    .get(`${adminRootPath}`, ({ status }) => status(503, payload));
}

async function createEnabledAdminRoutes(): Promise<Elysia> {
  try {
    return await createAdminRoutes();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Admin routes disabled', error);

    return createUnavailableAdminRoutes(message);
  }
}

let adminRoutesPromise: Promise<Elysia> | null = null;

export function createAdminPlugin(): Promise<Elysia> {
  if (!env.ADMIN_ENABLED) {
    return Promise.resolve(new Elysia({ name: 'admin-routes-disabled' }));
  }

  if (!adminRoutesPromise) {
    adminRoutesPromise = createEnabledAdminRoutes();
  }

  return adminRoutesPromise;
}
