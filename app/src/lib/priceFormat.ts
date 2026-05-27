type NumberSeparators = {
  decimal: string;
  group: string;
};

import { getCurrentNumberLocale } from './i18n/format';

function getNumberSeparators(locale?: string): NumberSeparators {
  const formatter = new Intl.NumberFormat(locale);
  const formatToParts =
    'formatToParts' in formatter && typeof formatter.formatToParts === 'function'
      ? formatter.formatToParts.bind(formatter)
      : null;

  if (formatToParts) {
    const parts = formatToParts(12345.6);
    const decimal = parts.find((part) => part.type === 'decimal')?.value ?? '.';
    const group = parts.find((part) => part.type === 'group')?.value ?? ',';

    return { decimal, group };
  }

  const formattedSample = formatter.format(12345.6);
  const separators = formattedSample.replace(/\d/g, '').split('');
  const decimal = separators.at(-1) ?? '.';
  const group =
    separators.find((separator) => separator !== decimal) ?? (decimal === ',' ? '.' : ',');

  return { decimal, group };
}

function findDecimalIndex(value: string, separators: NumberSeparators): number {
  const commonDecimalSeparators = ['.', ','];
  const lastLocaleDecimalIndex = value.lastIndexOf(separators.decimal);

  if (lastLocaleDecimalIndex >= 0) {
    return lastLocaleDecimalIndex;
  }

  const lastCommonSeparatorIndexes = commonDecimalSeparators
    .filter((separator) => separator !== separators.group)
    .map((separator) => value.lastIndexOf(separator))
    .filter((index) => index >= 0);

  return lastCommonSeparatorIndexes.length > 0 ? Math.max(...lastCommonSeparatorIndexes) : -1;
}

function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function sanitizeLocalizedPriceInput(value: string, locale?: string): string {
  const separators = getNumberSeparators(locale);
  const decimalIndex = findDecimalIndex(value, separators);
  const wholeInput = decimalIndex >= 0 ? value.slice(0, decimalIndex) : value;
  const decimalInput = decimalIndex >= 0 ? value.slice(decimalIndex + 1) : '';
  const whole = onlyDigits(wholeInput).replace(/^0+(?=\d)/, '');
  const decimals = onlyDigits(decimalInput).slice(0, 2);

  if (decimalIndex < 0) {
    return whole;
  }

  return `${whole || '0'}.${decimals}`;
}

export function formatLocalizedPriceInput(value: string, locale?: string): string {
  if (!value) {
    return '0';
  }

  const separators = getNumberSeparators(locale);
  const [wholeValue = '0', decimalValue] = value.split('.');
  const whole = Number(wholeValue || '0').toLocaleString(locale);

  if (value.endsWith('.')) {
    return `${whole}${separators.decimal}`;
  }

  if (decimalValue !== undefined) {
    return `${whole}${separators.decimal}${decimalValue}`;
  }

  return whole;
}

export function formatLocalizedCurrencyAmount(
  currency: string,
  value: string,
  locale?: string,
): string {
  const numericValue = Number(value);

  if (!Number.isFinite(numericValue) || numericValue <= 0) {
    return `${currency} 0`;
  }

  return `${currency} ${new Intl.NumberFormat(locale, {
    maximumFractionDigits: 2,
  }).format(numericValue)}`;
}

/** Uses the current app language's number locale automatically */
export function formatCurrentCurrencyAmount(currency: string, value: string): string {
  const locale = getCurrentNumberLocale();
  const numericValue = Number(value);

  if (!Number.isFinite(numericValue) || numericValue <= 0) {
    return `${currency} 0`;
  }

  return `${currency} ${new Intl.NumberFormat(locale, {
    maximumFractionDigits: 2,
  }).format(numericValue)}`;
}
