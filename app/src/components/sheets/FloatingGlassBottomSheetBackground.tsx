import { BlurView } from 'expo-blur';
import { Platform, StyleSheet, useColorScheme as useNativeColorScheme, View } from 'react-native';

import { resolveThemeMode, useThemeStore } from '../../store/theme';
import { floatingBottomSheetGlassMetrics } from './floatingBottomSheet';

const isAndroid = Platform.OS === 'android';

export function FloatingGlassBottomSheetBackground(): JSX.Element {
  const themeMode = useThemeStore((state) => state.mode);
  const systemScheme = useNativeColorScheme();
  const isDark = resolveThemeMode(themeMode, systemScheme) === 'dark';

  return (
    <>
      {isAndroid ? (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: isDark
                ? 'rgba(32, 32, 28, 0.94)'
                : floatingBottomSheetGlassMetrics.androidFallbackColor,
            },
          ]}
        />
      ) : (
        <BlurView
          intensity={floatingBottomSheetGlassMetrics.blurIntensity}
          tint={isDark ? 'dark' : 'light'}
          style={StyleSheet.absoluteFill}
        />
      )}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: isAndroid
              ? isDark
                ? 'rgba(248, 246, 240, 0.04)'
                : floatingBottomSheetGlassMetrics.androidOverlayColor
              : isDark
                ? 'rgba(21, 21, 18, 0.28)'
                : floatingBottomSheetGlassMetrics.overlayColor,
          },
        ]}
      />
    </>
  );
}
