import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

import { resetAnalyticsUser } from '../lib/analytics';

const SESSION_STORAGE_KEY = 'car.auth.session';

type StoredSession = {
  accessToken: string;
  refreshToken: string;
};

type SessionState = {
  accessToken: string | null;
  refreshToken: string | null;
  hydrated: boolean;
  setTokens: (tokens: { accessToken: string; refreshToken: string }) => void;
  hydrate: () => Promise<void>;
  clear: () => void;
};

async function saveSession(tokens: StoredSession): Promise<void> {
  const serialized = JSON.stringify(tokens);

  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(SESSION_STORAGE_KEY, serialized);
    return;
  }

  await SecureStore.setItemAsync(SESSION_STORAGE_KEY, serialized);
}

async function readSession(): Promise<StoredSession | null> {
  const value =
    typeof window !== 'undefined' && window.localStorage
      ? window.localStorage.getItem(SESSION_STORAGE_KEY)
      : await SecureStore.getItemAsync(SESSION_STORAGE_KEY);

  if (!value) {
    return null;
  }

  const parsed = JSON.parse(value) as Partial<StoredSession>;

  if (!parsed.accessToken || !parsed.refreshToken) {
    return null;
  }

  return {
    accessToken: parsed.accessToken,
    refreshToken: parsed.refreshToken,
  };
}

async function clearStoredSession(): Promise<void> {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    return;
  }

  await SecureStore.deleteItemAsync(SESSION_STORAGE_KEY);
}

export const useSessionStore = create<SessionState>((set) => ({
  accessToken: null,
  refreshToken: null,
  hydrated: false,
  setTokens: ({ accessToken, refreshToken }) => {
    set({ accessToken, refreshToken });
    void saveSession({ accessToken, refreshToken });
  },
  hydrate: async () => {
    const session = await readSession();

    if (!session) {
      set({ hydrated: true });
      return;
    }

    set({
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
      hydrated: true,
    });
  },
  clear: () => {
    set({ accessToken: null, refreshToken: null });
    void clearStoredSession();
  },
}));

export function setSessionTokens(tokens: { accessToken: string; refreshToken: string }): void {
  useSessionStore.getState().setTokens(tokens);
}

export function clearSessionTokens(): void {
  resetAnalyticsUser();
  useSessionStore.getState().clear();
}

export async function hydrateSessionStore(): Promise<void> {
  await useSessionStore.getState().hydrate();
}
