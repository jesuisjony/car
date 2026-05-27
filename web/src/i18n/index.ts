/**
 * i18n foundation stub for the marketing site (web/).
 *
 * The primary i18n system lives in @car/app (i18next + expo-localization + 4 locales).
 * Web currently uses static Spanish strings (Argentina-first marketing).
 *
 * For future parity:
 * - Import LanguageCodeSchema / supportedLanguageCodes from '@car/shared'
 * - Consider a lightweight i18next or native switcher if the site grows.
 * - Keep provider strings in @car/integrations when country-specific.
 *
 * Do not duplicate the full locale files here unless the marketing site
 * requires fully translated landing pages.
 */

export { supportedLanguageCodes, type LanguageCode } from '@car/shared';
export const DEFAULT_LOCALE = 'es-AR' as const;
