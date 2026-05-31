import { createHmac } from 'node:crypto';

import { env } from '../config/env';
import { decryptAes256Gcm, encryptAes256Gcm, decodeBase64Key } from './crypto/aes-gcm';
import {
  getVersionedKey,
  loadVersionedKeysFromJson,
  type VersionedKeyMap,
} from './crypto/versioned-keys';

let cachedEncryptionKeys: VersionedKeyMap | null = null;
let cachedHashKey: Buffer | null = null;

function getEncryptionKeys(): VersionedKeyMap {
  if (cachedEncryptionKeys) {
    return cachedEncryptionKeys;
  }

  cachedEncryptionKeys = loadVersionedKeysFromJson({
    keysJson: env.PII_ENCRYPTION_KEYS_JSON,
    label: 'PII_ENCRYPTION_KEYS_JSON',
  });

  return cachedEncryptionKeys;
}

function getActiveEncryptionKey(): { version: number; key: Buffer } {
  const version = env.PII_ACTIVE_KEY_VERSION;
  const key = getVersionedKey(getEncryptionKeys(), version, 'PII encryption');

  return { version, key };
}

function getHashKey(): Buffer {
  if (cachedHashKey) {
    return cachedHashKey;
  }

  cachedHashKey = decodeBase64Key(env.PII_HASH_KEY, 'PII_HASH_KEY');
  return cachedHashKey;
}

function normalizePii(value: string): string {
  return value.trim();
}

export function encryptPii(value: string | null | undefined): string | null {
  if (value == null) {
    return null;
  }

  const normalized = normalizePii(value);
  if (!normalized) {
    return null;
  }

  const { version, key } = getActiveEncryptionKey();
  const encrypted = encryptAes256Gcm(key, normalized);

  return [
    `v${version}`,
    encrypted.ivBase64,
    encrypted.authTagBase64,
    encrypted.ciphertextBase64,
  ].join(':');
}

export function decryptPiiSafe(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }

  try {
    return decryptPii(value);
  } catch {
    return null;
  }
}

export function decryptPii(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }

  const [versionLabel, iv, authTag, encrypted] = value.split(':');
  const version = Number(versionLabel?.replace(/^v/, ''));

  if (!Number.isInteger(version) || !iv || !authTag || !encrypted) {
    throw new Error('Encrypted PII value has an invalid format');
  }

  const key = getVersionedKey(getEncryptionKeys(), version, 'PII encrypted value');

  return decryptAes256Gcm(key, {
    ivBase64: iv,
    authTagBase64: authTag,
    ciphertextBase64: encrypted,
  });
}

export function hashPii(value: string | null | undefined): string | null {
  if (value == null) {
    return null;
  }

  const normalized = normalizePii(value);
  if (!normalized) {
    return null;
  }

  return createHmac('sha256', getHashKey()).update(normalized, 'utf8').digest('hex');
}

export function encryptedPiiUpdate(input: {
  dni?: string | null;
  phoneNumber?: string | null;
  driverLicenseNumber?: string | null;
}) {
  return {
    ...(input.dni !== undefined
      ? {
          dni: null,
          dniEncrypted: encryptPii(input.dni),
          dniHash: hashPii(input.dni),
        }
      : {}),
    ...(input.phoneNumber !== undefined
      ? {
          phoneNumberEncrypted: encryptPii(input.phoneNumber),
          phoneNumberHash: hashPii(input.phoneNumber),
        }
      : {}),
    ...(input.driverLicenseNumber !== undefined
      ? {
          driverLicenseNumber: null,
          driverLicenseNumberEncrypted: encryptPii(input.driverLicenseNumber),
          driverLicenseNumberHash: hashPii(input.driverLicenseNumber),
        }
      : {}),
  };
}
