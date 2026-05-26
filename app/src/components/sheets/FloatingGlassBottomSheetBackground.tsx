import { BlurView } from 'expo-blur';
import { Platform, StyleSheet, View } from 'react-native';

import { useResolvedAppTheme } from '../../lib/themeColors';
import { floatingBottomSheetGlassMetrics } from './floatingBottomSheet';

const isAndroid = Platform.OS === 'android';

export function FloatingGlassBottomSheetBackground(): JSX.Element {
  const isDark = useResolvedAppTheme() === 'dark';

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
