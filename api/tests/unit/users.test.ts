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

  it('returns not found when a demo user has no verification fixture', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/users/user-lucia/verifications'),
    );
    const payload = (await response.json()) as { message: string };

    expect(response.status).toBe(404);
    expect(payload.message).toBe('User verifications not found');
  });
});
