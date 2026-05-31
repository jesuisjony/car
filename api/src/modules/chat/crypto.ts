import { randomBytes } from 'node:crypto';

import { eq } from 'drizzle-orm';

import { env } from '../../config/env';
import { chatKeyVersions } from '../../db/schema';
import { db } from '../../lib/db';
import {
  decryptAes256Gcm,
  encryptAes256Gcm,
  decodeBase64Key,
  fromLegacyEncryptedValue,
  toLegacyEncryptedValue,
} from '../../lib/crypto/aes-gcm';
import {
  getVersionedKey,
  loadVersionedKeysFromJson,
  type VersionedKeyMap,
} from '../../lib/crypto/versioned-keys';

type ActiveDataKey = {
  version: number;
  key: Buffer;
};

const DATA_KEY_CACHE_TTL_MS = 5 * 60 * 1000;

let cachedMasterKeys: VersionedKeyMap | null = null;
const cachedDataKeys = new Map<number, { key: Buffer; expiresAt: number }>();

function getMasterKeys(): VersionedKeyMap {
  if (cachedMasterKeys) {
    return cachedMasterKeys;
  }

  cachedMasterKeys = loadVersionedKeysFromJson({
    keysJson: env.CHAT_MASTER_KEYS_JSON,
    label: 'CHAT_MASTER_KEYS_JSON',
  });

  return cachedMasterKeys;
}

function encryptRaw(key: Buffer, plaintext: string) {
  return toLegacyEncryptedValue(encryptAes256Gcm(key, plaintext));
}

function decryptRaw(
  key: Buffer,
  input: { encrypted: string; iv: string; authTag: string },
): string {
  return decryptAes256Gcm(key, fromLegacyEncryptedValue(input));
}

async function ensureDataKeyVersion(version: number): Promise<ActiveDataKey> {
  const cached = cachedDataKeys.get(version);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      version,
      key: cached.key,
    };
  }

  const row = await db
    .select({
      version: chatKeyVersions.version,
      wrappedDek: chatKeyVersions.wrappedDek,
      wrapIv: chatKeyVersions.wrapIv,
      wrapAuthTag: chatKeyVersions.wrapAuthTag,
    })
    .from(chatKeyVersions)
    .where(eq(chatKeyVersions.version, version))
    .limit(1);

  const masterKey = getVersionedKey(getMasterKeys(), version, 'CHAT master key');

  if (!row[0]) {
    const dek = randomBytes(32);
    const wrapped = encryptRaw(masterKey, dek.toString('base64'));

    await db
      .insert(chatKeyVersions)
      .values({
        version,
        wrappedDek: wrapped.encrypted,
        wrapIv: wrapped.iv,
        wrapAuthTag: wrapped.authTag,
        isActive: true,
        activatedAt: new Date(),
      })
      .onConflictDoNothing({ target: chatKeyVersions.version });

    const inserted = await db
      .select({
        version: chatKeyVersions.version,
        wrappedDek: chatKeyVersions.wrappedDek,
        wrapIv: chatKeyVersions.wrapIv,
        wrapAuthTag: chatKeyVersions.wrapAuthTag,
      })
      .from(chatKeyVersions)
      .where(eq(chatKeyVersions.version, version))
      .limit(1);

    if (!inserted[0]) {
      throw new Error('Unable to initialize chat data key version');
    }

    const unwrapped = decryptRaw(masterKey, {
      encrypted: inserted[0].wrappedDek,
      iv: inserted[0].wrapIv,
      authTag: inserted[0].wrapAuthTag,
    });

    const key = decodeBase64Key(unwrapped, `data key version ${version}`);
    cachedDataKeys.set(version, { key, expiresAt: Date.now() + DATA_KEY_CACHE_TTL_MS });

    return {
      version: inserted[0].version,
      key,
    };
  }

  const unwrapped = decryptRaw(masterKey, {
    encrypted: row[0].wrappedDek,
    iv: row[0].wrapIv,
    authTag: row[0].wrapAuthTag,
  });

  const key = decodeBase64Key(unwrapped, `data key version ${version}`);
  cachedDataKeys.set(version, { key, expiresAt: Date.now() + DATA_KEY_CACHE_TTL_MS });

  return {
    version: row[0].version,
    key,
  };
}

async function getActiveDataKey(): Promise<ActiveDataKey> {
  return ensureDataKeyVersion(env.CHAT_ACTIVE_KEY_VERSION);
}

export async function encryptChatPayload(payload: string): Promise<{
  encryptedContent: string;
  iv: string;
  authTag: string;
  keyVersion: number;
}> {
  const activeDataKey = await getActiveDataKey();
  const encrypted = encryptRaw(activeDataKey.key, payload);

  return {
    encryptedContent: encrypted.encrypted,
    iv: encrypted.iv,
    authTag: encrypted.authTag,
    keyVersion: activeDataKey.version,
  };
}

export async function decryptChatPayload(input: {
  encryptedContent: string;
  iv: string;
  authTag: string;
  keyVersion: number;
}): Promise<string> {
  const keyMaterial = await ensureDataKeyVersion(input.keyVersion);

  return decryptRaw(keyMaterial.key, {
    encrypted: input.encryptedContent,
    iv: input.iv,
    authTag: input.authTag,
  });
}
