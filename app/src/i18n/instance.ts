import i18n from 'i18next';

import type { LanguageCode } from '@car/shared';

export async function changeLanguage(lng: LanguageCode): Promise<void> {
  await i18n.changeLanguage(lng);
}

export { i18n };

export default i18n;
