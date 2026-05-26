import * as SecureStore from 'expo-secure-store';
import { beforeEach, describe, expect, it } from 'vitest';

import { resolveThemeMode, useThemeStore } from '../src/store/theme';

const THEME_STORAGE_KEY = 'car.theme.mode';

describe('theme store', () => {
  beforeEach(async () => {
    await SecureStore.deleteItemAsync(THEME_STORAGE_KEY);
    useThemeStore.setState({ hydrated: false, mode: 'system' });
  });

  it('defaults to system mode', () => {
    expect(useThemeStore.getState().mode).toBe('system');
  });

  it('hydrates a persisted mode', async () => {
    await SecureStore.setItemAsync(THEME_STORAGE_KEY, 'dark');

    await useThemeStore.getState().hydrate();

    expect(useThemeStore.getState().hydrated).toBe(true);
    expect(useThemeStore.getState().mode).toBe('dark');
  });

  it('resolves explicit light and dark modes without using system scheme', () => {
    expect(resolveThemeMode('light', 'dark')).toBe('light');
    expect(resolveThemeMode('dark', 'light')).toBe('dark');
  });

  it('resolves system mode from the system scheme', () => {
    expect(resolveThemeMode('system', 'dark')).toBe('dark');
    expect(resolveThemeMode('system', 'light')).toBe('light');
    expect(resolveThemeMode('system', null)).toBe('light');
  });

  it('falls back to system when persisted data is invalid', async () => {
    await SecureStore.setItemAsync(THEME_STORAGE_KEY, 'sepia');

    await useThemeStore.getState().hydrate();

    expect(useThemeStore.getState().mode).toBe('system');
  });
});
