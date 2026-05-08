type UnknownRecord = Record<string, unknown>;

export type ExtractedDiditLicenseDecision = {
  issuingCountry: string | null;
  licenseNumber: string | null;
  licenseCategory: string | null;
  expiresAt: string | null;
  documentType: string | null;
};

const licenseDocumentTypes = new Set([
  'DL',
  'DRIVER_LICENSE',
  'DRIVER_LICENCE',
  'LICENSE',
  'LICENCE',
]);

function asRecord(value: unknown): UnknownRecord {
  return typeof value === 'object' && value !== null ? (value as UnknownRecord) : {};
}

function getNestedValue(value: UnknownRecord, path: readonly string[]): unknown {
  let current: unknown = value;

  for (const key of path) {
    if (typeof current !== 'object' || current === null || !(key in (current as UnknownRecord))) {
      return undefined;
    }

    current = (current as UnknownRecord)[key];
  }

  return current;
}

function pickFirstString(
  value: UnknownRecord,
  paths: readonly (readonly string[])[],
): string | null {
  for (const path of paths) {
    const candidate = getNestedValue(value, path);

    if (typeof candidate === 'string' && candidate.trim().length > 0) {
      return candidate.trim();
    }
  }

  return null;
}

function normalizeCountryCode(input: string | null): string | null {
  if (!input) {
    return null;
  }

  return input.trim().slice(0, 2).toUpperCase();
}

function normalizeDocumentType(input: string | null): string | null {
  if (!input) {
    return null;
  }

  return input.trim().replace(/\s+/g, '_').toUpperCase();
}

export function extractDiditLicenseDecision(decision: unknown): ExtractedDiditLicenseDecision {
  const payload = asRecord(decision);

  const issuingCountry = normalizeCountryCode(
    pickFirstString(payload, [
      ['license', 'issuing_country'],
      ['license', 'issuingCountry'],
      ['driver_license', 'issuing_country'],
      ['driver_license', 'issuingCountry'],
      ['document', 'issuing_country'],
      ['document', 'issuingCountry'],
      ['issuing_country'],
      ['issuingCountry'],
      ['country_code'],
      ['countryCode'],
      ['country'],
    ]),
  );

  const documentType = normalizeDocumentType(
    pickFirstString(payload, [
      ['license', 'document_type'],
      ['license', 'documentType'],
      ['document', 'type'],
      ['document_type'],
      ['documentType'],
      ['id_type'],
      ['idType'],
      ['type'],
    ]),
  );

  const licenseNumber = pickFirstString(payload, [
    ['license', 'number'],
    ['license', 'license_number'],
    ['license_number'],
    ['licenseNumber'],
    ['document', 'number'],
    ['number'],
  ]);

  const licenseCategory = pickFirstString(payload, [
    ['license', 'category'],
    ['license', 'class'],
    ['license_class'],
    ['licenseClass'],
    ['category'],
    ['class'],
  ]);

  const expiresAt = pickFirstString(payload, [
    ['license', 'expires_at'],
    ['license', 'expiry_date'],
    ['license', 'expiryDate'],
    ['expires_at'],
    ['expiry_date'],
    ['expiryDate'],
    ['expiration_date'],
    ['expirationDate'],
  ]);

  return {
    issuingCountry,
    licenseNumber,
    licenseCategory,
    expiresAt,
    documentType,
  };
}

export function isArgentineDriverLicenseDecision(decision: unknown): boolean {
  const extracted = extractDiditLicenseDecision(decision);

  if (extracted.issuingCountry !== 'AR') {
    return false;
  }

  if (!extracted.documentType) {
    return true;
  }

  return licenseDocumentTypes.has(extracted.documentType);
}
