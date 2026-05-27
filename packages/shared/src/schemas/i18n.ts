import { z } from 'zod';

export const LanguageCodeSchema = z.enum(['es-AR', 'en-US', 'pt-BR', 'ru']);
export type LanguageCode = z.infer<typeof LanguageCodeSchema>;

export const supportedLanguageCodes: readonly LanguageCode[] = [
  'es-AR',
  'en-US',
  'pt-BR',
  'ru',
] as const;

export const supportedLanguages = [
  { code: 'es-AR', label: 'Spanish (Argentina)', nativeLabel: 'Español (Argentina)' },
  { code: 'en-US', label: 'English (United States)', nativeLabel: 'English (United States)' },
  { code: 'pt-BR', label: 'Portuguese (Brazil)', nativeLabel: 'Português do Brasil' },
  { code: 'ru', label: 'Russian', nativeLabel: 'Русский' },
] as const;
