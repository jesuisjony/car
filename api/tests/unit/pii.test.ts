import { describe, expect, it } from 'vitest';

import {
  decryptPii,
  decryptPiiSafe,
  encryptedPiiUpdate,
  encryptPii,
  hashPii,
} from '../../src/lib/pii';

describe('PII crypto helpers', () => {
  it('encrypts and decrypts PII values with versioned ciphertext', () => {
    const encrypted = encryptPii(' 12345678 ');

    expect(encrypted).toMatch(/^v1:/);
    expect(encrypted).not.toContain('12345678');
    expect(decryptPii(encrypted)).toBe('12345678');
  });

  it('returns deterministic blind hashes for lookup without exposing plaintext', () => {
    const first = hashPii('12345678');
    const second = hashPii(' 12345678 ');

    expect(first).toBe(second);
    expect(first).toMatch(/^[a-f0-9]{64}$/);
    expect(first).not.toContain('12345678');
  });

  it('returns null from decryptPiiSafe when ciphertext is invalid', () => {
    expect(decryptPiiSafe('not-valid-ciphertext')).toBeNull();
    expect(decryptPiiSafe(null)).toBeNull();
  });

  it('builds updates that clear DNI and license plaintext but keep phone compatibility', () => {
    const update = encryptedPiiUpdate({
      dni: '12345678',
      phoneNumber: '+541112345678',
      driverLicenseNumber: 'B1234567',
    });

    expect(update.dni).toBeNull();
    expect(update.driverLicenseNumber).toBeNull();
    expect(update.dniEncrypted).toBeTypeOf('string');
    expect(update.driverLicenseNumberEncrypted).toBeTypeOf('string');
    expect(update.phoneNumberEncrypted).toBeTypeOf('string');
    expect('phoneNumber' in update).toBe(false);
  });
});
