import { i18n } from './config';
export {
  i18n,
  initI18n,
  changeLanguage,
  supportedLanguageCodes,
  type SupportedLanguage,
} from './config';
export { useTranslation } from 'react-i18next';
import type { TOptions } from 'i18next';

// Re-export the language store for convenience in components
import { useLanguageStore, type LanguageCode } from '../store/language';

export {
  useLanguageStore,
  hydrateLanguageStore,
  getCurrentLanguage,
  supportedLanguages,
  isLanguageCode,
  type LanguageCode,
} from '../store/language';
export const useI18nReady = () => useLanguageStore((s) => s.i18nReady);

// Convenience alias used by the language picker (full server + local + i18n sync)
export const changeAppLanguage = (code: LanguageCode) =>
  useLanguageStore.getState().setLanguage(code);

/** Escape hatch for dynamic keys during the extraction phase */
const translateDynamic = i18n.t as unknown as (key: string, options?: string | TOptions) => string;
export const tDynamic = (key: string, options?: string | TOptions) =>
  translateDynamic(key, options);

// Formatting helpers (always use current language)
export * from '../lib/i18n/format';
