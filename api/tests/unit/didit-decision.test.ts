import { describe, expect, it } from 'vitest';

import {
  extractDiditLicenseDecision,
  isArgentineDriverLicenseDecision,
} from '@car/integrations-ar';

describe('didit decision extraction', () => {
  it('extracts license details from V3 id_verifications payloads', () => {
    const decision = {
      id_verifications: [
        {
          document_type: 'Driver License',
          issuing_state: 'ARG',
          document_number: 'AR-12345',
          expiration_date: '2032-05-10',
          extra_fields: {
            dl_categories: ['B1'],
          },
        },
      ],
    };

    const extracted = extractDiditLicenseDecision(decision);

    expect(extracted).toEqual({
      issuingCountry: 'AR',
      licenseNumber: 'AR-12345',
      licenseCategory: 'B1',
      expiresAt: '2032-05-10',
      documentType: 'DRIVER_LICENSE',
    });

    expect(isArgentineDriverLicenseDecision(decision)).toBe(true);
  });

  it('extracts license details from V2-style id_verification payloads', () => {
    const decision = {
      id_verification: {
        issuing_country: 'AR',
        document_type: 'DL',
        document_number: 'DL-998877',
      },
    };

    const extracted = extractDiditLicenseDecision(decision);

    expect(extracted.issuingCountry).toBe('AR');
    expect(extracted.documentType).toBe('DL');
    expect(extracted.licenseNumber).toBe('DL-998877');
    expect(isArgentineDriverLicenseDecision(decision)).toBe(true);
  });

  it('extracts license details when response wraps content under decision', () => {
    const decision = {
      decision: {
        id_verifications: [
          {
            document_type: 'DL',
            issuing_state: 'AR',
            document_number: 'AR-WRAPPED-1',
          },
        ],
      },
    };

    const extracted = extractDiditLicenseDecision(decision);

    expect(extracted.issuingCountry).toBe('AR');
    expect(extracted.documentType).toBe('DL');
    expect(extracted.licenseNumber).toBe('AR-WRAPPED-1');
    expect(isArgentineDriverLicenseDecision(decision)).toBe(true);
  });

  it('does not treat non-argentine documents as valid driver licenses', () => {
    const decision = {
      id_verifications: [
        {
          document_type: 'Driver License',
          issuing_state: 'ESP',
          document_number: 'ES-123',
        },
      ],
    };

    expect(isArgentineDriverLicenseDecision(decision)).toBe(false);
  });

  it('accepts AR driver evidence when document type is absent but license fields exist', () => {
    const decision = {
      issuing_country: 'AR',
      license_number: 'AR-111',
      category: 'B2',
    };

    expect(isArgentineDriverLicenseDecision(decision)).toBe(true);
  });

  it('rejects ambiguous AR payloads without a license type or fields', () => {
    const decision = {
      issuing_country: 'AR',
      status: 'Approved',
    };

    expect(isArgentineDriverLicenseDecision(decision)).toBe(false);
  });
});
