import { describe, expect, it } from 'vitest';

import { createApiApp } from '../../src/app';

describe('users routes', () => {
  it('returns driver preferences in the public user payload', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(new Request('http://localhost/users/user-manuel'));
    const payload = (await response.json()) as {
      user: {
        id: string;
        driverPreferences: {
          defaultLuggageCapacity: {
            small: number;
            medium: number;
            large: number;
          };
        } | null;
      };
    };

    expect(response.status).toBe(200);
    expect(payload.user.id).toBe('user-manuel');
    expect(payload.user.driverPreferences).not.toBeNull();
    expect(payload.user.driverPreferences?.defaultLuggageCapacity).toEqual({
      small: 2,
      medium: 2,
      large: 2,
    });
  });

  it('returns verification progress for the driver-upgrade demo user', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/users/user-lucia/verifications'),
    );
    const payload = (await response.json()) as {
      verifications: Array<{
        label: string;
        done: boolean;
      }>;
    };

    expect(response.status).toBe(200);
    expect(payload.verifications).toEqual([
      { label: 'Identidad validada', done: true },
      { label: 'Teléfono verificado', done: true },
      { label: 'Licencia de conducir', done: false },
      { label: 'Vehículo verificado', done: false },
      { label: 'Antecedentes penales', done: false },
    ]);
  });

  it('returns the public verification checklist for users without explicit progress', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/users/user-marcos/verifications'),
    );
    const payload = (await response.json()) as {
      verifications: Array<{
        label: string;
        done: boolean;
      }>;
    };

    expect(response.status).toBe(200);
    expect(payload.verifications).toEqual([
      { label: 'Identidad validada', done: false },
      { label: 'Teléfono verificado', done: true },
      { label: 'Licencia de conducir', done: false },
      { label: 'Vehículo verificado', done: false },
      { label: 'Antecedentes penales', done: false },
    ]);
  });
});
