export type ManualDriverLicenseValidationInput = {
  issuingCountry: string;
  licenseNumber: string;
  expiresAt?: string;
  frontEvidenceUrl: string;
  backEvidenceUrl?: string;
  selfieEvidenceUrl?: string;
};

export type ManualDriverLicenseValidationResult = {
  status: 'approved' | 'rejected' | 'requires_review';
  normalizedCountry: string;
  reason: string | null;
};

function normalizeCountry(country: string): string {
  return country.trim().slice(0, 2).toUpperCase();
}

function isExpiredDate(input: string): boolean {
  const parsed = new Date(input);

  if (Number.isNaN(parsed.getTime())) {
    return false;
  }

  return parsed.getTime() < Date.now();
}

export function validateManualDriverLicenseSubmission(
  input: ManualDriverLicenseValidationInput,
): ManualDriverLicenseValidationResult {
  const normalizedCountry = normalizeCountry(input.issuingCountry);

  if (normalizedCountry !== 'AR') {
    return {
      status: 'rejected',
      normalizedCountry,
      reason: 'Only Argentine driver licenses are accepted for driver-license verification.',
    };
  }

  if (input.expiresAt && isExpiredDate(input.expiresAt)) {
    return {
      status: 'rejected',
      normalizedCountry,
      reason: 'The submitted driver license is expired.',
    };
  }

  if (!input.frontEvidenceUrl || !input.licenseNumber.trim()) {
    return {
      status: 'requires_review',
      normalizedCountry,
      reason: 'Missing required evidence or license data.',
    };
  }

  return {
    status: 'approved',
    normalizedCountry,
    reason: null,
  };
}
