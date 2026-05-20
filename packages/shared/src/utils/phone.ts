import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  getExampleNumber,
  isSupportedCountry,
  parsePhoneNumberFromString,
  type CountryCode,
} from 'libphonenumber-js/min';
import mobileExamples from 'libphonenumber-js/examples.mobile.json';

import { PHONE_COUNTRY_NAMES } from './phone-country-names';

export type PhoneCountryCode = CountryCode;

export type SupportedPhoneCountry = PhoneCountryCode;

export const DEFAULT_PHONE_COUNTRY: SupportedPhoneCountry = 'AR';

export type PhoneCountryOption = {
  code: SupportedPhoneCountry;
  flag: string;
  label: string;
  dialCode: string;
  example: string;
  internationalExample: string;
};

const PHONE_COUNTRY_PRIORITY: readonly SupportedPhoneCountry[] = [DEFAULT_PHONE_COUNTRY];

function getPhoneCountryName(country: PhoneCountryCode): string {
  return PHONE_COUNTRY_NAMES[country] ?? country;
}

function getPhoneCountrySortRank(country: PhoneCountryCode): number {
  const priorityIndex = PHONE_COUNTRY_PRIORITY.indexOf(country);
  return priorityIndex === -1 ? PHONE_COUNTRY_PRIORITY.length : priorityIndex;
}

function getPhoneCountryFlag(country: PhoneCountryCode): string {
  return Array.from(country)
    .map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65)
    .map((codePoint) => String.fromCodePoint(codePoint))
    .join('');
}

function buildPhoneCountryOption(country: PhoneCountryCode): PhoneCountryOption {
  const example = getExampleNumber(country, mobileExamples);

  return {
    code: country,
    flag: getPhoneCountryFlag(country),
    label: getPhoneCountryName(country),
    dialCode: `+${getCountryCallingCode(country)}`,
    example: example?.formatNational() ?? '',
    internationalExample: example?.formatInternational() ?? '',
  };
}

export const PHONE_COUNTRY_OPTIONS: readonly PhoneCountryOption[] = getCountries()
  .sort((left, right) => {
    const rankDelta = getPhoneCountrySortRank(left) - getPhoneCountrySortRank(right);

    if (rankDelta !== 0) {
      return rankDelta;
    }

    return getPhoneCountryName(left).localeCompare(getPhoneCountryName(right));
  })
  .map(buildPhoneCountryOption);

export const SUPPORTED_PHONE_COUNTRIES: readonly SupportedPhoneCountry[] =
  PHONE_COUNTRY_OPTIONS.map((country) => country.code);

const PHONE_COUNTRY_OPTION_MAP = new Map<SupportedPhoneCountry, PhoneCountryOption>(
  PHONE_COUNTRY_OPTIONS.map((country) => [country.code, country]),
);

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

export function isSupportedPhoneCountry(country: string): country is SupportedPhoneCountry {
  return isSupportedCountry(country);
}

export function getPhoneCountryOption(
  country: SupportedPhoneCountry = DEFAULT_PHONE_COUNTRY,
): PhoneCountryOption {
  return (
    PHONE_COUNTRY_OPTION_MAP.get(country) ?? PHONE_COUNTRY_OPTION_MAP.get(DEFAULT_PHONE_COUNTRY)!
  );
}

export function getPhoneExample(country: SupportedPhoneCountry = DEFAULT_PHONE_COUNTRY): string {
  return getPhoneCountryOption(country).example;
}
