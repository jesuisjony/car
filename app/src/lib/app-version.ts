import Constants from 'expo-constants';
import * as Application from 'expo-application';

/** Store-facing version shown in Settings (e.g. 0.1.0). */
export function getAppVersionLabel(): string {
  return Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? '—';
}

/**
 * Monotonic OTA counter (1, 2, 3…) baked into each published update via OTA_REVISION.
 * Not the EAS update UUID — that id cannot be remapped to a simple sequence.
 */
export function getOtaRevision(): number | null {
  const value = Constants.expoConfig?.extra?.otaRevision;
  return typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : null;
}
