import { designTokens, designTokenSnapshots, type DesignTokenSet } from '@car/ui';
import { useColorScheme as useNativeColorScheme } from 'react-native';

import { isStaticDemoMode } from './demoMode';
import { resolveThemeMode, useThemeStore, type ResolvedTheme } from '../store/theme';

export { designTokens, designTokenSnapshots, type DesignTokenSet };

export const appThemeColors = designTokens;

export function useResolvedAppTheme(): ResolvedTheme {
  const mode = useThemeStore((state) => state.mode);
  const systemScheme = useNativeColorScheme();
  return resolveThemeMode(mode, systemScheme);
}

export function useAppThemeColors(): DesignTokenSet {
  return appThemeColors[useResolvedAppTheme()];
}

export function useDemoAwareAppThemeColors(): DesignTokenSet {
  const resolvedTheme = useResolvedAppTheme();
  const colors = useAppThemeColors();

  if (isStaticDemoMode() && resolvedTheme !== 'dark') {
    return designTokens.light;
  }

  return colors;
}

/** Placeholder color for TextInput fields on token-backed screens. */
export function usePlaceholderTextColor(): string {
  return useAppThemeColors().tertiary;
}
