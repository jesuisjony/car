import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type MemoryStorage = Storage & {
  store: Map<string, string>;
};

function createMemoryStorage(): MemoryStorage {
  const store = new Map<string, string>();

  return {
    store,
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
}

describe('static demo runtime', () => {
  beforeEach(() => {
    vi.stubEnv('EXPO_PUBLIC_DEMO_MODE', 'static');
    vi.stubGlobal('window', {
      localStorage: createMemoryStorage(),
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('bootstraps the default verified driver session when none exists', async () => {
    const { bootstrapDefaultStaticDemoSession, getStaticDemoSession } =
      await import('../src/lib/staticDemoAuth');

    expect(getStaticDemoSession()).toBeNull();

    const session = bootstrapDefaultStaticDemoSession();

    expect(session).toMatchObject({
      user: {
        id: 'user-manuel',
        email: 'driver.verified@demo.car.test',
      },
    });
    expect(getStaticDemoSession()?.user.id).toBe('user-manuel');
  });

  it('serves static demo data on deep links before the shell bootstraps a session', async () => {
    const { getStaticDemoSession } = await import('../src/lib/staticDemoAuth');
    const { staticDemoApiRequest } = await import('../src/lib/staticDemoApi');

    expect(getStaticDemoSession()).toBeNull();

    await expect(staticDemoApiRequest('/trips/nearby')).resolves.toMatchObject({
      total: expect.any(Number),
      items: expect.arrayContaining([
        expect.objectContaining({
          driverName: expect.any(String),
        }),
      ]),
    });
    expect(getStaticDemoSession()?.user.id).toBe('user-manuel');
  });

  it('defaults the static demo theme to light when no theme is saved', async () => {
    const { hydrateThemeStore, useThemeStore } = await import('../src/store/theme');

    expect(useThemeStore.getState().mode).toBe('light');

    await hydrateThemeStore();

    expect(useThemeStore.getState()).toMatchObject({
      hydrated: true,
      mode: 'light',
    });
  });

  it('accepts known demo credentials and rejects invalid credentials', async () => {
    const { getStaticDemoSession, signInStaticDemo } = await import('../src/lib/staticDemoAuth');

    await expect(
      signInStaticDemo({
        email: 'passenger.cecilia@demo.car.test',
        password: 'DemoCecilia2026!',
      }),
    ).resolves.toMatchObject({
      user: {
        id: 'user-cecilia',
        email: 'passenger.cecilia@demo.car.test',
      },
    });
    expect(getStaticDemoSession()?.user.id).toBe('user-cecilia');

    await expect(
      signInStaticDemo({
        email: 'passenger.cecilia@demo.car.test',
        password: 'wrong-password',
      }),
    ).rejects.toThrow('Invalid demo email or password');
  });

  it('serves core route payloads from the static demo transport', async () => {
    const { signInStaticDemo } = await import('../src/lib/staticDemoAuth');
    const { staticDemoApiRequest } = await import('../src/lib/staticDemoApi');

    await signInStaticDemo({
      email: 'passenger.cecilia@demo.car.test',
      password: 'DemoCecilia2026!',
    });

    await expect(staticDemoApiRequest('/users/me')).resolves.toMatchObject({
      user: {
        id: 'user-cecilia',
      },
    });
    await expect(staticDemoApiRequest('/trips?origin=Buenos%20Aires')).resolves.toMatchObject({
      total: expect.any(Number),
      items: expect.arrayContaining([
        expect.objectContaining({
          id: 'trip-2',
          duration: expect.any(String),
        }),
      ]),
    });
    await expect(staticDemoApiRequest('/trips/trip-201')).resolves.toMatchObject({
      trip: {
        id: 'trip-201',
        origin: 'Buenos Aires',
        destination: 'Pinamar',
        status: 'upcoming',
      },
    });
    await expect(staticDemoApiRequest('/bus/trips?destination=Pinamar')).resolves.toMatchObject({
      enabled: true,
      total: expect.any(Number),
    });
    await expect(staticDemoApiRequest('/driver/dashboard')).resolves.toMatchObject({
      profile: {
        canCreateTrips: true,
      },
      externalReputationImport: {
        providerLabel: 'Carpoolear',
      },
    });

    await signInStaticDemo({
      email: 'driver.verified@demo.car.test',
      password: 'DemoDriver2026!',
    });

    await expect(staticDemoApiRequest('/driver/upcoming')).resolves.toMatchObject({
      items: expect.arrayContaining([
        expect.objectContaining({
          id: 'trip-101',
          pendingRequests: expect.arrayContaining([
            expect.objectContaining({
              passengerName: 'Cecilia Greirson',
            }),
          ]),
        }),
      ]),
    });
  });

  it('changes static demo API data when switching personas', async () => {
    const { signInStaticDemo } = await import('../src/lib/staticDemoAuth');
    const { staticDemoApiRequest } = await import('../src/lib/staticDemoApi');

    await signInStaticDemo({
      email: 'passenger.cecilia@demo.car.test',
      password: 'DemoCecilia2026!',
    });

    await expect(staticDemoApiRequest('/users/me')).resolves.toMatchObject({
      user: {
        id: 'user-cecilia',
        name: 'Cecilia Greirson',
      },
    });
    await expect(staticDemoApiRequest('/trips/upcoming')).resolves.toMatchObject({
      items: expect.arrayContaining([
        expect.objectContaining({
          id: 'trip-201',
          driverName: 'Manuel Belgrano',
        }),
      ]),
    });
    await expect(staticDemoApiRequest('/payments/wallet')).resolves.toMatchObject({
      wallet: {
        balance: 84200,
      },
    });

    await signInStaticDemo({
      email: 'driver.costa@demo.car.test',
      password: 'DemoCosta2026!',
    });

    await expect(staticDemoApiRequest('/users/me')).resolves.toMatchObject({
      user: {
        id: 'user-valentina',
        name: 'Valentina Costa',
      },
    });
    await expect(staticDemoApiRequest('/driver/dashboard')).resolves.toMatchObject({
      balance: {
        amount: 418500,
      },
      stats: {
        weeklyTrips: 8,
      },
    });
    await expect(staticDemoApiRequest('/driver/upcoming')).resolves.toMatchObject({
      items: expect.arrayContaining([
        expect.objectContaining({
          id: 'trip-costa-101',
          destination: 'Mar del Plata',
        }),
      ]),
    });
    await expect(staticDemoApiRequest('/payments/wallet')).resolves.toMatchObject({
      wallet: {
        balance: 418500,
      },
    });
  });

  it('normalizes legacy created demo trips before returning explore results', async () => {
    const { signInStaticDemo } = await import('../src/lib/staticDemoAuth');
    const { staticDemoApiRequest } = await import('../src/lib/staticDemoApi');

    window.localStorage.setItem(
      'car.demo.state.v1',
      JSON.stringify({
        createdTrips: [
          {
            id: 'legacy-created-trip',
            driverId: 'user-manuel',
            driverName: 'Manuel Belgrano',
            driverInitials: 'MB',
            driverRating: 4.8,
            originCity: 'Buenos Aires',
            destinationCity: 'Pinamar',
            departureAt: new Date().toISOString(),
            availableSeats: 2,
            seatPriceArsCents: 4500000,
          },
        ],
      }),
    );

    await signInStaticDemo({
      email: 'passenger.cecilia@demo.car.test',
      password: 'DemoCecilia2026!',
    });

    await expect(staticDemoApiRequest('/trips?origin=Buenos%20Aires')).resolves.toMatchObject({
      items: expect.arrayContaining([
        expect.objectContaining({
          id: 'legacy-created-trip',
          luggageCapacity: {
            small: 0,
            medium: 1,
            large: 0,
          },
          tripPreferences: {
            smoking: true,
            children: true,
            pets: true,
          },
        }),
      ]),
    });
  });

  it('keeps published demo trip departure time across explore and driver upcoming screens', async () => {
    const { signInStaticDemo } = await import('../src/lib/staticDemoAuth');
    const { staticDemoApiRequest } = await import('../src/lib/staticDemoApi');
    const departureAt = '2026-07-09T09:30:00.000-03:00';

    await signInStaticDemo({
      email: 'driver.verified@demo.car.test',
      password: 'DemoDriver2026!',
    });

    await staticDemoApiRequest('/trips', {
      method: 'POST',
      body: JSON.stringify({
        originCity: 'Buenos Aires',
        destinationCity: 'Pinamar',
        departureAt,
        availableSeats: 3,
        seatPriceArsCents: 4500000,
      }),
    });

    await signInStaticDemo({
      email: 'passenger.cecilia@demo.car.test',
      password: 'DemoCecilia2026!',
    });

    await expect(staticDemoApiRequest('/trips?destination=Pinamar')).resolves.toMatchObject({
      items: expect.arrayContaining([
        expect.objectContaining({
          id: 'demo-created-trip-1',
          departureAt,
        }),
      ]),
    });

    await signInStaticDemo({
      email: 'driver.verified@demo.car.test',
      password: 'DemoDriver2026!',
    });

    await expect(staticDemoApiRequest('/driver/upcoming')).resolves.toMatchObject({
      items: expect.arrayContaining([
        expect.objectContaining({
          id: 'demo-created-trip-1',
          departureTime: '09:30',
          arrivalTime: '14:15',
          duration: '4h 45m',
        }),
      ]),
    });
  });

  it('rejects malformed static demo JSON payloads with a 400 error', async () => {
    const { staticDemoApiRequest } = await import('../src/lib/staticDemoApi');

    await expect(
      staticDemoApiRequest('/auth/profile', {
        method: 'PATCH',
        body: '{bad json',
      }),
    ).rejects.toMatchObject({
      statusCode: 400,
      message: 'Invalid JSON body',
    });
  });

  it('resets local demo data', async () => {
    const { signInStaticDemo } = await import('../src/lib/staticDemoAuth');
    const { resetStaticDemoData, staticDemoApiRequest } = await import('../src/lib/staticDemoApi');

    await signInStaticDemo({
      email: 'passenger.cecilia@demo.car.test',
      password: 'DemoCecilia2026!',
    });
    await staticDemoApiRequest('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify({ bio: 'Temporary demo bio' }),
    });

    await expect(staticDemoApiRequest('/users/me')).resolves.toMatchObject({
      user: {
        bio: 'Temporary demo bio',
      },
    });

    resetStaticDemoData();

    await expect(staticDemoApiRequest('/users/me')).resolves.not.toMatchObject({
      user: {
        bio: 'Temporary demo bio',
      },
    });
  });
});
