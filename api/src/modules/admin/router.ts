import type AdminJS from 'adminjs';
import type { CurrentAdmin } from 'adminjs';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

type AdminRouteContext = {
  body?: unknown;
  params: Record<string, string>;
  query: Record<string, string | undefined>;
  request: Request;
  set: {
    headers: Record<string, string | number>;
    status?: number | string;
  };
};

type AdminElysia = {
  get: (path: string, handler: () => Promise<Response>) => unknown;
  route: (
    method: string,
    path: string,
    handler: (ctx: AdminRouteContext) => Promise<unknown>,
  ) => unknown;
};

export type AdminAsset = {
  path: string;
  src: string;
};

export type AdminRouteDefinition = {
  action: string;
  contentType?: string;
  Controller: new (
    args: { admin: AdminJS },
    currentAdmin?: CurrentAdmin,
  ) => Record<string, (request: unknown, response: unknown) => Promise<unknown> | unknown>;
  method: string;
  path: string;
};

export type AdminRouterContract = {
  assets: AdminAsset[];
  routes: AdminRouteDefinition[];
};

type ResponseCollector = {
  _getData: () => unknown;
  _getHeaders: () => Record<string, string>;
  end: (chunk?: unknown) => ResponseCollector;
  header: (name: string, value: unknown) => ResponseCollector;
  json: (payload: unknown) => unknown;
  locals: Record<string, unknown>;
  redirect: (url: string, statusCode?: number) => ResponseCollector;
  removeHeader: (name: string) => ResponseCollector;
  send: (payload: unknown) => unknown;
  setHeader: (name: string, value: unknown) => ResponseCollector;
  status: (code: number) => ResponseCollector;
  statusCode: number;
  write: (chunk: unknown) => boolean;
};

function getAssetContentType(path: string): string {
  switch (extname(path)) {
    case '.css':
      return 'text/css;charset=utf-8';
    case '.js':
      return 'text/javascript;charset=utf-8';
    case '.map':
      return 'application/json;charset=utf-8';
    case '.svg':
      return 'image/svg+xml';
    case '.woff':
      return 'font/woff';
    case '.woff2':
      return 'font/woff2';
    default:
      return 'application/octet-stream';
  }
}

function createResponseCollector(): ResponseCollector {
  let data: unknown;
  const headers: Record<string, string> = {};

  return {
    statusCode: 200,
    locals: {},
    setHeader(name, value) {
      headers[name.toLowerCase()] = String(value);
      return this;
    },
    header(name, value) {
      return this.setHeader(name, value);
    },
    removeHeader(name) {
      delete headers[name.toLowerCase()];
      return this;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.setHeader('content-type', 'application/json');
      data = payload;
      return payload;
    },
    send(payload) {
      data = payload;
      return payload;
    },
    write(chunk) {
      if (typeof data === 'string') {
        data += String(chunk);
        return true;
      }

      if (data === undefined || data === null) {
        data = chunk;
        return true;
      }

      data = `${String(data)}${String(chunk)}`;
      return true;
    },
    end(chunk) {
      if (chunk !== undefined) {
        this.write(chunk);
      }

      return this;
    },
    redirect(url, statusCode = 302) {
      this.statusCode = statusCode;
      this.setHeader('location', url);
      return this;
    },
    _getData() {
      return data;
    },
    _getHeaders() {
      return headers;
    },
  };
}

export function buildAdminAssets(
  router: AdminElysia,
  admin: AdminJS,
  adminRouter: AdminRouterContract,
): void {
  const componentBundlerRoute = adminRouter.routes.find(
    (route) => route.action === 'bundleComponents',
  );

  if (componentBundlerRoute) {
    buildAdminRoute(router, admin, componentBundlerRoute);
  }

  for (const asset of adminRouter.assets) {
    router.get(asset.path, async () => {
      const file = await readFile(asset.src);

      return new Response(file, {
        headers: { 'content-type': getAssetContentType(asset.src) },
      });
    });
  }
}

export function buildAdminRoutes(
  router: AdminElysia,
  admin: AdminJS,
  adminRouter: AdminRouterContract,
  adminGetter: (ctx: unknown) => CurrentAdmin | undefined,
): void {
  for (const route of adminRouter.routes) {
    buildAdminRoute(router, admin, route, adminGetter);
  }
}

function buildAdminRoute(
  router: AdminElysia,
  admin: AdminJS,
  route: AdminRouteDefinition,
  adminGetter?: (ctx: unknown) => CurrentAdmin | undefined,
): void {
  const elysiaPath = route.path.replace(/{/g, ':').replace(/}/g, '');

  router.route(route.method, elysiaPath, async (ctx) => {
    const currentAdmin = adminGetter?.(ctx);
    const controller = new route.Controller({ admin }, currentAdmin);
    const response = createResponseCollector();
    const payload =
      ctx.request.method.toUpperCase() === 'POST'
        ? { ...((ctx.body as Record<string, unknown> | undefined) ?? {}) }
        : {};

    const actionRequest = {
      ...ctx.request,
      method: ctx.request.method.toLowerCase(),
      params: ctx.params,
      payload,
      query: ctx.query,
    };

    const controllerAction = controller[route.action];

    if (!controllerAction) {
      throw new Error(`Admin route action "${route.action}" is not available`);
    }

    const result = await controllerAction.call(controller, actionRequest, response);
    const headers = response._getHeaders();

    for (const [name, value] of Object.entries(headers)) {
      ctx.set.headers[name] = value;
    }

    if (result !== undefined) {
      if (route.contentType) {
        ctx.set.headers['content-type'] = route.contentType;
      } else if (typeof result === 'string') {
        ctx.set.headers['content-type'] = 'text/html;charset=utf-8';
      }

      ctx.set.status = response.statusCode || 200;
      return result;
    }

    ctx.set.status = response.statusCode || 200;
    return response._getData();
  });
}
