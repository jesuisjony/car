import { useSyncExternalStore } from 'react';

import {
  demoAuthAccounts,
  resolveDemoAuthAccountByEmail,
  resolveDemoUserById,
  type DemoAuthAccount,
} from '@car/shared';

const DEMO_SESSION_STORAGE_KEY = 'car.demo.session';

export const DEFAULT_DEMO_ACCOUNT_KEY: DemoAuthAccount['key'] = 'verified-driver';

type StaticDemoUser = {
  id: string;
  email: string;
  emailVerified: boolean;
  name: string;
  fullName: string;
  phoneNumber: string;
  phoneNumberVerified: boolean;
  verificationStatus: string;
  verificationLevel: string;
  preferredLanguage: string;
};

export type StaticDemoSession = {
  user: StaticDemoUser;
  session: {
    id: string;
  };
};

type StaticDemoSessionSnapshot = {
  data: StaticDemoSession | null;
  isPending: false;
  isAuthenticated: boolean;
  user: StaticDemoUser | null;
  error: null;
};

const subscribers = new Set<() => void>();
let cachedSnapshotKey: string | null = null;
let cachedSnapshot: StaticDemoSessionSnapshot | null = null;

function emitSessionChange(): void {
  for (const subscriber of subscribers) {
    subscriber();
  }
}

function subscribeSession(listener: () => void): () => void {
  subscribers.add(listener);
  return () => {
    subscribers.delete(listener);
  };
}

function getStorage(): Storage | null {
  if (typeof window === 'undefined') {
    return null;
  }

  return window.localStorage;
}

function toStaticDemoSession(account: DemoAuthAccount): StaticDemoSession {
  const demoUser = resolveDemoUserById(account.demoUserId);
  const fullName = demoUser?.name ?? account.email;

  return {
    user: {
      id: account.demoUserId,
      email: account.email,
      emailVerified: account.emailVerified,
      name: fullName,
      fullName,
      phoneNumber: account.phoneNumber,
      phoneNumberVerified: account.phoneNumberVerified,
      verificationStatus: account.verificationStatus,
      verificationLevel: account.verificationLevel,
      preferredLanguage: 'es-AR',
    },
    session: {
      id: `demo-session-${account.key}`,
    },
  };
}

export function getStaticDemoSession(): StaticDemoSession | null {
  const rawValue = getStorage()?.getItem(DEMO_SESSION_STORAGE_KEY);

  if (!rawValue) {
    return null;
  }

  try {
    const parsed = JSON.parse(rawValue) as { email?: string };
    const account = parsed.email ? resolveDemoAuthAccountByEmail(parsed.email) : null;

    return account ? toStaticDemoSession(account) : null;
  } catch {
    return null;
  }
}

function getStaticDemoSnapshot(): StaticDemoSessionSnapshot {
  const session = getStaticDemoSession();
  const snapshotKey = session?.user.email ?? 'anonymous';

  if (cachedSnapshot && cachedSnapshotKey === snapshotKey) {
    return cachedSnapshot;
  }

  cachedSnapshotKey = snapshotKey;
  cachedSnapshot = {
    data: session,
    isPending: false,
    isAuthenticated: Boolean(session),
    user: session?.user ?? null,
    error: null,
  };

  return cachedSnapshot;
}

export function useStaticDemoSession(): StaticDemoSessionSnapshot {
  return useSyncExternalStore(subscribeSession, getStaticDemoSnapshot, getStaticDemoSnapshot);
}

export async function signInStaticDemo(input: {
  email: string;
  password: string;
}): Promise<StaticDemoSession> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const account = demoAuthAccounts.find(
    (candidate) =>
      candidate.email.toLowerCase() === normalizedEmail && candidate.password === input.password,
  );

  if (!account) {
    throw new Error('Invalid demo email or password');
  }

  getStorage()?.setItem(DEMO_SESSION_STORAGE_KEY, JSON.stringify({ email: account.email }));
  emitSessionChange();
  return toStaticDemoSession(account);
}

export function signOutStaticDemo(): void {
  getStorage()?.removeItem(DEMO_SESSION_STORAGE_KEY);
  emitSessionChange();
}

export function bootstrapDefaultStaticDemoSession(): StaticDemoSession | null {
  const existingSession = getStaticDemoSession();

  if (existingSession) {
    return existingSession;
  }

  const account = demoAuthAccounts.find((candidate) => candidate.key === DEFAULT_DEMO_ACCOUNT_KEY);

  if (!account) {
    return null;
  }

  getStorage()?.setItem(DEMO_SESSION_STORAGE_KEY, JSON.stringify({ email: account.email }));
  emitSessionChange();
  return toStaticDemoSession(account);
}
