export type Locale = {
  languageCode?: string | null;
  regionCode?: string | null;
};

export function getLocales(): Locale[] {
  return [{ languageCode: 'es', regionCode: 'AR' }];
}
