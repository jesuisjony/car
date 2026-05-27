import { getCurrentLanguage } from '../../store/language';

/**
 * Maps our app LanguageCode to the best Intl locale for numbers/dates.
 * Keeps Argentine number style (1.234,56) when user has Spanish selected.
 */
export function getCurrentNumberLocale(): string {
  const lang = getCurrentLanguage();
  switch (lang) {
    case 'es-AR':
      return 'es-AR';
    case 'en-US':
      return 'en-US';
    case 'pt-BR':
      return 'pt-BR';
    case 'ru':
      return 'ru-RU';
    default:
      return 'es-AR';
  }
}

/** Returns a human-friendly label for the current formatting locale */
export function getCurrentLocaleLabel(): string {
  const lang = getCurrentLanguage();
  switch (lang) {
    case 'es-AR':
      return 'es-AR';
    case 'en-US':
      return 'en-US';
    case 'pt-BR':
      return 'pt-BR';
    case 'ru':
      return 'ru-RU';
    default:
      return 'es-AR';
  }
}

export function formatCurrencyAmount(
  amount: number,
  currency: string = 'ARS',
  options?: Intl.NumberFormatOptions,
): string {
  const locale = getCurrentNumberLocale();
  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
    ...options,
  }).format(amount);

  return `${currency} ${formatted}`;
}

export function formatPriceCents(cents: number, currency: string = 'ARS'): string {
  return formatCurrencyAmount(cents / 100, currency, { maximumFractionDigits: 0 });
}

/** Wrapper around toLocaleString using current app locale */
export function toLocaleString(value: number, options?: Intl.NumberFormatOptions): string {
  return value.toLocaleString(getCurrentNumberLocale(), options);
}

/** Date formatting helpers using current locale */
export function formatDate(
  date: Date | string | number,
  options?: Intl.DateTimeFormatOptions,
): string {
  const d = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
  return d.toLocaleDateString(getCurrentNumberLocale(), options);
}

export function formatTime(
  date: Date | string | number,
  options?: Intl.DateTimeFormatOptions,
): string {
  const d = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
  return d.toLocaleTimeString(getCurrentNumberLocale(), {
    hour: '2-digit',
    minute: '2-digit',
    ...options,
  });
}

export function formatDateTime(
  date: Date | string | number,
  options?: Intl.DateTimeFormatOptions,
): string {
  const d = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
  return d.toLocaleString(getCurrentNumberLocale(), options);
}
