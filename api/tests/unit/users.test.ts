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
          defaultTripPreferences: {
            smoking: boolean;
            children: boolean;
            pets: boolean;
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
    expect(payload.user.driverPreferences?.defaultTripPreferences).toEqual({
      smoking: false,
      children: true,
      pets: false,
    });
  });

  it('returns verification progress for the driver-upgrade demo user', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/users/user-lucia/verifications'),
    );
    const payload = (await response.json()) as {
      verifications: Array<{
        key: string;
        i18nKey: string;
        label: string;
        done: boolean;
      }>;
    };

    expect(response.status).toBe(200);
    expect(payload.verifications).toEqual([
      {
        key: 'identity',
        i18nKey: 'verification.items.identityValidated',
        label: 'Identidad validada',
        done: true,
      },
      {
        key: 'phone',
        i18nKey: 'verification.items.phoneVerified',
        label: 'Teléfono verificado',
        done: true,
      },
      {
        key: 'driver_license',
        i18nKey: 'verification.items.driverLicense',
        label: 'Licencia de conducir',
        done: false,
      },
      {
        key: 'vehicle',
        i18nKey: 'verification.items.vehicleVerified',
        label: 'Vehículo verificado',
        done: false,
      },
      {
        key: 'background_check',
        i18nKey: 'verification.items.backgroundCheck',
        label: 'Antecedentes penales',
        done: false,
      },
    ]);
  });

  it('returns the public verification checklist for users without explicit progress', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/users/user-marcos/verifications'),
    );
    const payload = (await response.json()) as {
      verifications: Array<{
        key: string;
        i18nKey: string;
        label: string;
        done: boolean;
      }>;
    };

    expect(response.status).toBe(200);
    expect(payload.verifications).toEqual([
      {
        key: 'identity',
        i18nKey: 'verification.items.identityValidated',
        label: 'Identidad validada',
        done: false,
      },
      {
        key: 'phone',
        i18nKey: 'verification.items.phoneVerified',
        label: 'Teléfono verificado',
        done: true,
      },
      {
        key: 'driver_license',
        i18nKey: 'verification.items.driverLicense',
        label: 'Licencia de conducir',
        done: false,
      },
      {
        key: 'vehicle',
        i18nKey: 'verification.items.vehicleVerified',
        label: 'Vehículo verificado',
        done: false,
      },
      {
        key: 'background_check',
        i18nKey: 'verification.items.backgroundCheck',
        label: 'Antecedentes penales',
        done: false,
      },
    ]);
  });
});
