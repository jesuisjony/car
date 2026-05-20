import type AdminJS from 'adminjs';
import type { CurrentAdmin } from 'adminjs';
import type { Elysia } from 'elysia';

type AdminAsset = {
  path: string;
  src: string;
};

type AdminRouteDefinition = {
  action: string;
  contentType?: string;
  Controller: new (
    args: { admin: AdminJS },
    currentAdmin?: CurrentAdmin,
  ) => Record<string, (request: unknown, response: unknown) => Promise<unknown> | unknown>;
  method: string;
  path: string;
};

type AdminRouterContract = {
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
  router: Elysia,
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
    router.get(asset.path, () => Bun.file(asset.src));
  }
}

export function buildAdminRoutes(
  router: Elysia,
  admin: AdminJS,
  adminRouter: AdminRouterContract,
  adminGetter: (ctx: { currentAdmin?: CurrentAdmin }) => CurrentAdmin | undefined,
): void {
  for (const route of adminRouter.routes) {
    buildAdminRoute(router, admin, route, adminGetter);
  }
}

function buildAdminRoute(
  router: Elysia,
  admin: AdminJS,
  route: AdminRouteDefinition,
  adminGetter?: (ctx: { currentAdmin?: CurrentAdmin }) => CurrentAdmin | undefined,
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

    const html = await controller[route.action](actionRequest, response);
    const headers = response._getHeaders();

    for (const [name, value] of Object.entries(headers)) {
      ctx.set.headers[name] = value;
    }

    if (html) {
      ctx.set.headers['content-type'] = route.contentType ?? 'text/html;charset=utf-8';
      ctx.set.status = response.statusCode || 200;
      return html;
    }

    ctx.set.status = response.statusCode || 200;
    return response._getData();
  });
}
