import { createCipheriv, createDecipheriv } from 'node:crypto';
import { randomBytes } from 'node:crypto';

export const AES_256_GCM = 'aes-256-gcm';
export const AES_GCM_IV_LENGTH_BYTES = 12;

export type AesGcmEncryptedPayload = {
  ciphertextBase64: string;
  ivBase64: string;
  authTagBase64: string;
};

export function decodeBase64Key(value: string, label: string): Buffer {
  const decoded = Buffer.from(value, 'base64');

  if (decoded.length !== 32) {
    throw new Error(`${label} must decode to exactly 32 bytes`);
  }

  return decoded;
}

export function encryptAes256Gcm(key: Buffer, plaintext: string): AesGcmEncryptedPayload {
  const iv = randomBytes(AES_GCM_IV_LENGTH_BYTES);
  const cipher = createCipheriv(AES_256_GCM, key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    ciphertextBase64: ciphertext.toString('base64'),
    ivBase64: iv.toString('base64'),
    authTagBase64: authTag.toString('base64'),
  };
}

export function decryptAes256Gcm(key: Buffer, input: AesGcmEncryptedPayload): string {
  const decipher = createDecipheriv(AES_256_GCM, key, Buffer.from(input.ivBase64, 'base64'));
  decipher.setAuthTag(Buffer.from(input.authTagBase64, 'base64'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(input.ciphertextBase64, 'base64')),
    decipher.final(),
  ]);

  return decrypted.toString('utf8');
}

export function toLegacyEncryptedValue(input: AesGcmEncryptedPayload): {
  encrypted: string;
  iv: string;
  authTag: string;
} {
  return {
    encrypted: input.ciphertextBase64,
    iv: input.ivBase64,
    authTag: input.authTagBase64,
  };
}

export function fromLegacyEncryptedValue(input: {
  encrypted: string;
  iv: string;
  authTag: string;
}): AesGcmEncryptedPayload {
  return {
    ciphertextBase64: input.encrypted,
    ivBase64: input.iv,
    authTagBase64: input.authTag,
  };
}
