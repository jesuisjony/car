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
    });
    await expect(staticDemoApiRequest('/bus/trips?destination=Pinamar')).resolves.toMatchObject({
      enabled: true,
      total: expect.any(Number),
    });
    await expect(staticDemoApiRequest('/driver/dashboard')).resolves.toMatchObject({
      profile: {
        canCreateTrips: true,
      },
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
