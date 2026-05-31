import { decodeBase64Key } from './aes-gcm';

export type VersionedKeyMap = Map<number, Buffer>;

export function loadVersionedKeysFromJson(input: {
  keysJson: string;
  label: string;
}): VersionedKeyMap {
  const parsed = JSON.parse(input.keysJson) as Record<string, string>;
  const map = new Map<number, Buffer>();

  for (const [version, key] of Object.entries(parsed)) {
    const numericVersion = Number(version);

    if (!Number.isInteger(numericVersion) || numericVersion <= 0) {
      throw new Error(`${input.label} includes an invalid key version`);
    }

    map.set(numericVersion, decodeBase64Key(key, `${input.label} version ${version}`));
  }

  if (map.size === 0) {
    throw new Error(`${input.label} must include at least one key version`);
  }

  return map;
}

export function getVersionedKey(map: VersionedKeyMap, version: number, label: string): Buffer {
  const key = map.get(version);

  if (!key) {
    throw new Error(`No key configured for ${label} version ${version}`);
  }

  return key;
}
