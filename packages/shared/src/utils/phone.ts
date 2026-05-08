import { AsYouType, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js/min';

export const SUPPORTED_PHONE_COUNTRIES = ['AR'] as const;

export type SupportedPhoneCountry = (typeof SUPPORTED_PHONE_COUNTRIES)[number];
export type PhoneCountryCode = CountryCode;

export const DEFAULT_PHONE_COUNTRY: SupportedPhoneCountry = 'AR';

const PHONE_EXAMPLES: Record<SupportedPhoneCountry, string> = {
  AR: '11 2345-6789',
};

function sanitizePhoneInput(value: string): string {
  const trimmed = value.trim();
  const onlyAllowedChars = trimmed.replace(/[^\d+]/g, '');

  if (!onlyAllowedChars.includes('+')) {
    return onlyAllowedChars;
  }

  return `+${onlyAllowedChars.replace(/\+/g, '')}`;
}

export function formatPhoneNumber(
  phone: string,
  country: PhoneCountryCode = DEFAULT_PHONE_COUNTRY,
): string {
  const normalizedInput = phone.trim();

  if (!normalizedInput) {
    return '';
  }

  const parsed = parsePhoneNumberFromString(normalizedInput, country);

  if (parsed?.isValid()) {
    if (parsed.country === country) {
      return parsed.formatNational();
    }

    return parsed.formatInternational();
  }

  return new AsYouType(country).input(sanitizePhoneInput(normalizedInput));
}

export function formatPhoneNumberAsYouType(
  phone: string,
  country: PhoneCountryCode = DEFAULT_PHONE_COUNTRY,
): string {
  return new AsYouType(country).input(sanitizePhoneInput(phone));
}

export function isValidPhoneNumber(
  phone: string,
  country: PhoneCountryCode = DEFAULT_PHONE_COUNTRY,
): boolean {
  const normalizedInput = phone.trim();

  if (!normalizedInput) {
    return false;
  }

  const parsed = parsePhoneNumberFromString(normalizedInput, country);
  return Boolean(parsed?.isValid());
}

export function normalizePhoneNumber(phone: string): string | null {
  const normalizedInput = phone.trim();

  if (!normalizedInput) {
    return null;
  }

  const parsed = parsePhoneNumberFromString(normalizedInput);
  if (parsed?.isValid()) {
    return parsed.number;
  }

  const parsedWithDefaultCountry = parsePhoneNumberFromString(
    normalizedInput,
    DEFAULT_PHONE_COUNTRY,
  );

  if (parsedWithDefaultCountry?.isValid()) {
    return parsedWithDefaultCountry.number;
  }

  return null;
}

export function normalizePhoneNumberForCountry(
  phone: string,
  country: PhoneCountryCode = DEFAULT_PHONE_COUNTRY,
): string | null {
  const normalizedInput = phone.trim();

  if (!normalizedInput) {
    return null;
  }

  const parsed = parsePhoneNumberFromString(normalizedInput, country);
  if (parsed?.isValid()) {
    return parsed.number;
  }

  return null;
}

export function getCountryFromPhone(phone: string): PhoneCountryCode | null {
  const normalizedInput = phone.trim();

  if (!normalizedInput) {
    return null;
  }

  const parsed = parsePhoneNumberFromString(normalizedInput);
  return parsed?.country ?? null;
}

export function getPhoneExample(country: SupportedPhoneCountry = DEFAULT_PHONE_COUNTRY): string {
  return PHONE_EXAMPLES[country];
}
