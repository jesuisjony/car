import { describe, expect, it } from 'vitest';
import { Elysia } from 'elysia';
import type AdminJS from 'adminjs';

import { buildAdminRoutes, type AdminRouteDefinition } from '../../src/modules/admin/router';

class BoundController {
  private readonly admin: AdminJS;

  constructor(args: { admin: AdminJS }) {
    this.admin = args.admin;
  }

  async dashboard() {
    return {
      rootPath: this.admin.options.rootPath,
      service: 'admin-test',
    };
  }
}

describe('admin router adapter', () => {
  it('calls AdminJS controller actions with the controller instance binding', async () => {
    const app = new Elysia({ prefix: '/admin' });
    const admin = {
      options: {
        rootPath: '/admin',
      },
    } as unknown as AdminJS;
    const routes: AdminRouteDefinition[] = [
      {
        action: 'dashboard',
        Controller: BoundController,
        method: 'GET',
        path: '/api/dashboard',
      },
    ];

    buildAdminRoutes(app, admin, { assets: [], routes }, () => undefined);

    const response = await app.handle(new Request('http://localhost/admin/api/dashboard'));

    await expect(response.json()).resolves.toEqual({
      rootPath: '/admin',
      service: 'admin-test',
    });
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/json');
  });
});
