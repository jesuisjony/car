import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

import { eq } from 'drizzle-orm';

import { env } from '../../config/env';
import { chatKeyVersions } from '../../db/schema';
import { db } from '../../lib/db';

type MasterKeyMap = Map<number, Buffer>;

type EncryptedValue = {
  encrypted: string;
  iv: string;
  authTag: string;
};

type ActiveDataKey = {
  version: number;
  key: Buffer;
};

const AES_ALGO = 'aes-256-gcm';
const IV_LENGTH_BYTES = 12;

let cachedMasterKeys: MasterKeyMap | null = null;

function decodeBase64Key(value: string, label: string): Buffer {
  const decoded = Buffer.from(value, 'base64');

  if (decoded.length !== 32) {
    throw new Error(`${label} must decode to exactly 32 bytes`);
  }

  return decoded;
}

function getMasterKeys(): MasterKeyMap {
  if (cachedMasterKeys) {
    return cachedMasterKeys;
  }

  const parsed = JSON.parse(env.CHAT_MASTER_KEYS_JSON) as Record<string, string>;
  const map = new Map<number, Buffer>();

  for (const [version, key] of Object.entries(parsed)) {
    const numericVersion = Number(version);

    if (!Number.isInteger(numericVersion) || numericVersion <= 0) {
      throw new Error('CHAT_MASTER_KEYS_JSON includes an invalid key version');
    }

    map.set(numericVersion, decodeBase64Key(key, `CHAT_MASTER_KEYS_JSON version ${version}`));
  }

  if (map.size === 0) {
    throw new Error('CHAT_MASTER_KEYS_JSON must include at least one key version');
  }

  cachedMasterKeys = map;
  return map;
}

function encryptRaw(key: Buffer, plaintext: string): EncryptedValue {
  const iv = randomBytes(IV_LENGTH_BYTES);
  const cipher = createCipheriv(AES_ALGO, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    encrypted: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
  };
}

function decryptRaw(key: Buffer, input: EncryptedValue): string {
  const decipher = createDecipheriv(AES_ALGO, key, Buffer.from(input.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(input.authTag, 'base64'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(input.encrypted, 'base64')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

async function ensureDataKeyVersion(version: number): Promise<ActiveDataKey> {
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

  const masterKey = getMasterKeys().get(version);

  if (!masterKey) {
    throw new Error(`No master key configured for CHAT_ACTIVE_KEY_VERSION=${version}`);
  }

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

    return {
      version: inserted[0].version,
      key: decodeBase64Key(unwrapped, `data key version ${version}`),
    };
  }

  const unwrapped = decryptRaw(masterKey, {
    encrypted: row[0].wrappedDek,
    iv: row[0].wrapIv,
    authTag: row[0].wrapAuthTag,
  });

  return {
    version: row[0].version,
    key: decodeBase64Key(unwrapped, `data key version ${version}`),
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
