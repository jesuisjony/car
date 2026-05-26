import { useColorScheme as useNativeColorScheme } from 'react-native';
import { useColorScheme as useNativeWindColorScheme } from 'nativewind';
import type { PropsWithChildren } from 'react';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';

import { hydrateThemeStore, resolveThemeMode, useThemeStore } from '../store/theme';

export function ThemeProvider({ children }: PropsWithChildren): JSX.Element {
  const { setColorScheme } = useNativeWindColorScheme();
  const systemScheme = useNativeColorScheme();
  const hydrated = useThemeStore((state) => state.hydrated);
  const mode = useThemeStore((state) => state.mode);
  const resolvedTheme = resolveThemeMode(mode, systemScheme);

  useEffect(() => {
    void hydrateThemeStore();
  }, []);

  useEffect(() => {
    setColorScheme(mode);
  }, [mode, setColorScheme]);

  return (
    <>
      <StatusBar style={resolvedTheme === 'dark' ? 'light' : 'dark'} />
      {hydrated ? children : null}
    </>
  );
}
