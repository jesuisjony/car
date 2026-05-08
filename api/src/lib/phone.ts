import {
  DEFAULT_PHONE_COUNTRY,
  formatPhoneNumber,
  getCountryFromPhone,
  isValidPhoneNumber,
  normalizePhoneNumber,
  normalizePhoneNumberForCountry,
  type PhoneCountryCode,
  type SupportedPhoneCountry,
} from '@car/shared';

export type NormalizedPhoneResult = {
  e164: string;
  country: PhoneCountryCode;
  display: string;
};

export function normalizePhoneForStorage(
  phoneNumber: string,
  country: SupportedPhoneCountry = DEFAULT_PHONE_COUNTRY,
): NormalizedPhoneResult | null {
  const e164 =
    normalizePhoneNumberForCountry(phoneNumber, country) ?? normalizePhoneNumber(phoneNumber);

  if (!e164) {
    return null;
  }

  const resolvedCountry = getCountryFromPhone(e164) ?? country;

  return {
    e164,
    country: resolvedCountry,
    display: formatPhoneNumber(e164, resolvedCountry),
  };
}

export function isValidE164Phone(phoneNumber: string): boolean {
  const normalizedPhone = normalizePhoneNumber(phoneNumber);

  if (!normalizedPhone || normalizedPhone !== phoneNumber) {
    return false;
  }

  const phoneCountry = getCountryFromPhone(normalizedPhone) ?? DEFAULT_PHONE_COUNTRY;
  return isValidPhoneNumber(normalizedPhone, phoneCountry);
}
