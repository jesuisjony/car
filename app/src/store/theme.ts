import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

import { isStaticDemoMode } from '../lib/demoMode';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

const THEME_STORAGE_KEY = 'car.theme.mode';
const themeModes: readonly ThemeMode[] = ['light', 'dark', 'system'];

function isThemeMode(value: unknown): value is ThemeMode {
  return typeof value === 'string' && themeModes.includes(value as ThemeMode);
}

async function saveThemeMode(mode: ThemeMode): Promise<void> {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    return;
  }

  await SecureStore.setItemAsync(THEME_STORAGE_KEY, mode);
}

async function readThemeMode(): Promise<ThemeMode> {
  const value =
    typeof window !== 'undefined' && window.localStorage
      ? window.localStorage.getItem(THEME_STORAGE_KEY)
      : await SecureStore.getItemAsync(THEME_STORAGE_KEY);

  if (isThemeMode(value)) {
    return value;
  }

  return isStaticDemoMode() ? 'light' : 'system';
}

export function resolveThemeMode(
  mode: ThemeMode,
  systemScheme: ResolvedTheme | 'unspecified' | null | undefined,
): ResolvedTheme {
  if (mode !== 'system') {
    return mode;
  }

  return systemScheme === 'dark' ? 'dark' : 'light';
}

type ThemeState = {
  hydrated: boolean;
  mode: ThemeMode;
  hydrate: () => Promise<void>;
  setMode: (mode: ThemeMode) => void;
};

export const useThemeStore = create<ThemeState>((set) => ({
  hydrated: false,
  mode: isStaticDemoMode() ? 'light' : 'system',
  hydrate: async () => {
    const mode = await readThemeMode();
    set({ hydrated: true, mode });
  },
  setMode: (mode) => {
    set({ mode });
    void saveThemeMode(mode);
  },
}));

export async function hydrateThemeStore(): Promise<void> {
  await useThemeStore.getState().hydrate();
}
