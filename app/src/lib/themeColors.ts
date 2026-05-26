import { useColorScheme as useNativeColorScheme } from 'react-native';

import { resolveThemeMode, useThemeStore, type ResolvedTheme } from '../store/theme';

export const appThemeColors = {
  light: {
    app: '#F8F6F0',
    surface: '#FFFFFF',
    elevated: '#FFFFFF',
    muted: '#F1EFE7',
    subtle: '#FAF9F5',
    border: '#E5E3D9',
    primary: '#1C1C1C',
    secondary: '#555555',
    tertiary: '#8A8A8A',
    action: '#111111',
    actionText: '#FFFFFF',
    inverse: '#FFFFFF',
    accent: '#ECF39E',
    accentBorder: '#DDE884',
    accentText: '#111111',
    accentMutedText: '#555555',
    positive: '#55610E',
    bannerStrong: '#1C1C1C',
    bannerSoft: '#FFFFFF',
    bannerStrongText: '#FFFFFF',
    bannerSoftText: '#1C1C1C',
    bannerIconBackground: '#ECF39E',
    bannerDarkIconBackground: '#111111',
    bannerIcon: '#111111',
    bannerIconOnDark: '#ECF39E',
  },
  dark: {
    app: '#151512',
    surface: '#20201C',
    elevated: '#27261F',
    muted: '#2E2D27',
    subtle: '#2A2924',
    border: '#3A3830',
    primary: '#F8F6F0',
    secondary: '#D6D2C8',
    tertiary: '#A9A59A',
    action: '#D6D2C8',
    actionText: '#151512',
    inverse: '#111111',
    accent: '#ECF39E',
    accentBorder: '#55610E',
    accentText: '#111111',
    accentMutedText: '#555555',
    positive: '#ECF39E',
    bannerStrong: '#2E2D27',
    bannerSoft: '#3A3830',
    bannerStrongText: '#F8F6F0',
    bannerSoftText: '#F8F6F0',
    bannerIconBackground: '#111111',
    bannerDarkIconBackground: '#111111',
    bannerIcon: '#F8F6F0',
    bannerIconOnDark: '#F8F6F0',
  },
} as const;

export function useResolvedAppTheme(): ResolvedTheme {
  const mode = useThemeStore((state) => state.mode);
  const systemScheme = useNativeColorScheme();
  return resolveThemeMode(mode, systemScheme);
}

export function useAppThemeColors(): (typeof appThemeColors)[ResolvedTheme] {
  return appThemeColors[useResolvedAppTheme()];
}
