import * as SecureStore from 'expo-secure-store';
import * as Localization from 'expo-localization';
import { initReactI18next } from 'react-i18next';

import { LANGUAGE_STORAGE_KEY } from './constants';
import i18n, { changeLanguage } from './instance';
import esAR from './locales/es-AR';
import enUS from './locales/en-US';
import ptBR from './locales/pt-BR';
import ru from './locales/ru';

import { isLanguageCode, useLanguageStore } from '../store/language';
import { isStaticDemoMode } from '../lib/demoMode';

export const supportedLanguageCodes = ['es-AR', 'en-US', 'pt-BR', 'ru'] as const;
export type SupportedLanguage = (typeof supportedLanguageCodes)[number];

const resources = {
  'es-AR': { translation: esAR },
  'en-US': { translation: enUS },
  'pt-BR': { translation: ptBR },
  ru: { translation: ru },
};

function getBestSupportedLocale(deviceLocales: Localization.Locale[]): SupportedLanguage {
  for (const device of deviceLocales) {
    const lang = device.languageCode?.toLowerCase();
    const region = device.regionCode?.toUpperCase();

    if (lang === 'es') return 'es-AR';
    if (lang === 'en') return 'en-US';
    if (lang === 'pt' && region === 'BR') return 'pt-BR';
    if (lang === 'pt') return 'pt-BR';
    if (lang === 'ru') return 'ru';
  }
  return 'es-AR';
}

async function languageDetector() {
  if (isStaticDemoMode()) {
    return 'es-AR';
  }

  // 1. Check our persisted choice first (highest priority)
  try {
    const stored =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage.getItem(LANGUAGE_STORAGE_KEY)
        : await SecureStore.getItemAsync(LANGUAGE_STORAGE_KEY);

    if (stored && isLanguageCode(stored)) {
      return stored as SupportedLanguage;
    }
  } catch {
    // ignore storage errors
  }

  // 2. First-run: use device locale
  try {
    const deviceLocales = Localization.getLocales();
    return getBestSupportedLocale(deviceLocales);
  } catch {
    return 'es-AR';
  }
}

let isInitialized = false;

export async function initI18n(): Promise<void> {
  if (isInitialized) {
    useLanguageStore.getState().setI18nReady(true);
    return;
  }

  const initialLng = await languageDetector();

  await i18n.use(initReactI18next).init({
    resources,
    lng: initialLng,
    fallbackLng: 'es-AR',
    defaultNS: 'translation',
    interpolation: {
      escapeValue: false, // React already escapes
    },
    compatibilityJSON: 'v4', // RN / Hermes friendly
    react: {
      useSuspense: false, // Important for native + no flash
    },
    // Pluralization: i18next has built-in support for Russian (one/few/many/other)
    // Usage: t('trips.count', { count: 5 })
    // Keys in locale files use: count_one / count_few / count_many / count_other
    pluralSeparator: '_',
    // Debug only in development
    debug: __DEV__ && false,
  });

  isInitialized = true;

  if (typeof document !== 'undefined') {
    document.documentElement.lang = initialLng;
  }

  // Keep the runtime i18n language and Zustand store aligned on first run.
  useLanguageStore.getState().setCode(initialLng);
  useLanguageStore.getState().setI18nReady(true);
}

export { changeLanguage, i18n, LANGUAGE_STORAGE_KEY };

export default i18n;
