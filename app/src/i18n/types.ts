import 'i18next';
import type esAR from './locales/es-AR';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: {
      translation: typeof esAR;
    };
    returnNull: false;
  }
}
