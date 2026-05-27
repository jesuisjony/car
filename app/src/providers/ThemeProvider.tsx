import { useColorScheme as useNativeWindColorScheme } from 'nativewind';
import type { PropsWithChildren } from 'react';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';

import { useResolvedAppTheme } from '../lib/themeColors';
import { hydrateThemeStore, useThemeStore } from '../store/theme';
import { hydrateLanguageStore } from '../store/language';

export function ThemeProvider({ children }: PropsWithChildren): JSX.Element {
  const { setColorScheme } = useNativeWindColorScheme();
  const mode = useThemeStore((state) => state.mode);
  const resolvedTheme = useResolvedAppTheme();

  useEffect(() => {
    void hydrateThemeStore();
    void hydrateLanguageStore();
  }, []);

  useEffect(() => {
    setColorScheme(mode);
  }, [mode, setColorScheme]);

  return (
    <>
      <StatusBar style={resolvedTheme === 'dark' ? 'light' : 'dark'} />
      {children}
    </>
  );
}
