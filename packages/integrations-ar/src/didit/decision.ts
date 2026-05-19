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
  'DRIVERS_LICENSE',
  'DRIVERS_LICENCE',
  'DRIVING_LICENSE',
  'DRIVING_LICENCE',
  'LICENCIA_DE_CONDUCIR',
  'CARNET_DE_CONDUCIR',
  'LICENSE',
  'LICENCE',
]);

function asRecord(value: unknown): UnknownRecord {
  return typeof value === 'object' && value !== null ? (value as UnknownRecord) : {};
}

function asRecordArray(value: unknown): UnknownRecord[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((entry) => asRecord(entry)).filter((entry) => Object.keys(entry).length > 0);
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

function pushIfRecord(target: UnknownRecord[], value: unknown): void {
  const record = asRecord(value);

  if (Object.keys(record).length > 0) {
    target.push(record);
  }
}

function collectSourcesFromRecord(sources: UnknownRecord[], payload: UnknownRecord): void {
  pushIfRecord(sources, payload);
  pushIfRecord(sources, payload.license);
  pushIfRecord(sources, payload.driver_license);
  pushIfRecord(sources, payload.document);
  pushIfRecord(sources, payload.id_verification);

  for (const entry of asRecordArray(payload.id_verifications)) {
    pushIfRecord(sources, entry);
    pushIfRecord(sources, entry.extra_fields);
    pushIfRecord(sources, entry.mrz);
  }

  for (const entry of asRecordArray(payload.nfc_verifications)) {
    pushIfRecord(sources, entry);
    pushIfRecord(sources, entry.chip_data);
  }

  for (const entry of asRecordArray(payload.database_validations)) {
    pushIfRecord(sources, entry);
    pushIfRecord(sources, entry.screened_data);
  }
}

function collectDecisionSources(payload: UnknownRecord): UnknownRecord[] {
  const sources: UnknownRecord[] = [];

  collectSourcesFromRecord(sources, payload);

  const nestedDecision = asRecord(payload.decision);
  if (Object.keys(nestedDecision).length > 0) {
    collectSourcesFromRecord(sources, nestedDecision);
  }

  return sources;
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

function pickFirstStringFromSources(
  sources: readonly UnknownRecord[],
  paths: readonly (readonly string[])[],
): string | null {
  for (const source of sources) {
    const candidate = pickFirstString(source, paths);

    if (candidate) {
      return candidate;
    }
  }

  return null;
}

function pickFirstStringArrayValue(
  sources: readonly UnknownRecord[],
  paths: readonly (readonly string[])[],
): string | null {
  for (const source of sources) {
    for (const path of paths) {
      const candidate = getNestedValue(source, path);

      if (!Array.isArray(candidate)) {
        continue;
      }

      for (const entry of candidate) {
        if (typeof entry === 'string' && entry.trim().length > 0) {
          return entry.trim();
        }
      }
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
  const sources = collectDecisionSources(payload);

  const issuingCountry = normalizeCountryCode(
    pickFirstStringFromSources(sources, [
      ['license', 'issuing_country'],
      ['license', 'issuingCountry'],
      ['driver_license', 'issuing_country'],
      ['driver_license', 'issuingCountry'],
      ['document', 'issuing_country'],
      ['document', 'issuingCountry'],
      ['issuing_country'],
      ['issuingCountry'],
      ['issuing_state'],
      ['issuingState'],
      ['country_code'],
      ['countryCode'],
      ['country'],
      ['nationality'],
      ['id_country'],
      ['chip_data', 'issuing_country'],
      ['screened_data', 'id_country'],
    ]),
  );

  const documentType = normalizeDocumentType(
    pickFirstStringFromSources(sources, [
      ['license', 'document_type'],
      ['license', 'documentType'],
      ['document', 'type'],
      ['document_type'],
      ['documentType'],
      ['id_type'],
      ['idType'],
      ['type'],
      ['mrz', 'document_type'],
    ]),
  );

  const licenseNumber = pickFirstStringFromSources(sources, [
    ['license', 'number'],
    ['license', 'license_number'],
    ['license_number'],
    ['licenseNumber'],
    ['document', 'number'],
    ['document_number'],
    ['identification_number'],
    ['personal_number'],
    ['number'],
    ['mrz', 'document_number'],
  ]);

  const licenseCategory =
    pickFirstStringFromSources(sources, [
      ['license', 'category'],
      ['license', 'class'],
      ['license_class'],
      ['licenseClass'],
      ['category'],
      ['class'],
      ['dl_category'],
      ['driver_license_category'],
      ['extra_fields', 'dl_category'],
    ]) ??
    pickFirstStringArrayValue(sources, [['extra_fields', 'dl_categories'], ['dl_categories']]);

  const expiresAt = pickFirstStringFromSources(sources, [
    ['license', 'expires_at'],
    ['license', 'expiry_date'],
    ['license', 'expiryDate'],
    ['expires_at'],
    ['expiry_date'],
    ['expiryDate'],
    ['expiration_date'],
    ['expirationDate'],
    ['document_expiration_date'],
    ['mrz', 'expiry_date'],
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
    return Boolean(extracted.licenseNumber || extracted.licenseCategory);
  }

  return licenseDocumentTypes.has(extracted.documentType);
}
