import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

import { apiRequest } from '../lib/api';
import { isStaticDemoMode } from '../lib/demoMode';

import { LANGUAGE_STORAGE_KEY } from '../i18n/constants';
import { changeLanguage as changeI18nLanguage } from '../i18n/instance';

import { LanguageCodeSchema, supportedLanguages as sharedSupportedLanguages } from '@car/shared';
import type { LanguageCode } from '@car/shared';
export type { LanguageCode } from '@car/shared';

export const supportedLanguages = sharedSupportedLanguages;

export function isLanguageCode(value: unknown): value is LanguageCode {
  return LanguageCodeSchema.safeParse(value).success;
}

async function saveLanguageCode(code: LanguageCode): Promise<void> {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, code);
    return;
  }

  await SecureStore.setItemAsync(LANGUAGE_STORAGE_KEY, code);
}

async function readLanguageCode(): Promise<LanguageCode> {
  if (isStaticDemoMode()) {
    return 'es-AR';
  }

  const value =
    typeof window !== 'undefined' && window.localStorage
      ? window.localStorage.getItem(LANGUAGE_STORAGE_KEY)
      : await SecureStore.getItemAsync(LANGUAGE_STORAGE_KEY);

  return isLanguageCode(value) ? value : 'es-AR';
}

type LanguageState = {
  hydrated: boolean;
  code: LanguageCode;
  i18nReady: boolean;
  hydrate: () => Promise<void>;
  setCode: (code: LanguageCode) => void;
  /**
   * Full language change: local store + i18next + best-effort server sync.
   * Safe to call from UI; does not throw.
   */
  setLanguage: (code: LanguageCode) => Promise<void>;
  setI18nReady: (ready: boolean) => void;
};

export const useLanguageStore = create<LanguageState>((set, get) => ({
  hydrated: false,
  code: 'es-AR',
  i18nReady: false,
  hydrate: async () => {
    const code = await readLanguageCode();
    set({ hydrated: true, code });
  },
  setCode: (code) => {
    if (isStaticDemoMode() && code !== 'es-AR') {
      set({ code: 'es-AR' });
      return;
    }

    set({ code });
    void saveLanguageCode(code);
  },
  setLanguage: async (code: LanguageCode) => {
    if (isStaticDemoMode()) {
      if (get().code !== 'es-AR') {
        set({ code: 'es-AR' });
        await changeI18nLanguage('es-AR');
      }
      return;
    }

    const { code: current } = get();
    if (code === current) return;

    // 1. Immediate local + runtime switch (no flash, great UX)
    set({ code });
    void saveLanguageCode(code);
    await changeI18nLanguage(code);

    // 2. Best-effort sync to server (user can be logged out)
    try {
      await apiRequest('/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ preferredLanguage: code }),
      });
    } catch {
      // Non-fatal — language is already applied locally.
      // Next login will reconcile via /users/me if we wire it.
    }
  },
  setI18nReady: (ready) => set({ i18nReady: ready }),
}));

export async function hydrateLanguageStore(): Promise<void> {
  await useLanguageStore.getState().hydrate();
}

export function getCurrentLanguage(): LanguageCode {
  return useLanguageStore.getState().code;
}
