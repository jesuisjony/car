import { BlurView } from 'expo-blur';
import { Platform, StyleSheet, View } from 'react-native';

import { isStaticDemoMode } from '../../lib/demoMode';
import { useResolvedAppTheme } from '../../lib/themeColors';
import { floatingBottomSheetGlassMetrics } from './floatingBottomSheet';

const isAndroid = Platform.OS === 'android';

export function FloatingGlassBottomSheetBackground(): JSX.Element {
  const isDark = useResolvedAppTheme() === 'dark';
  const isDemoMode = isStaticDemoMode();
  const blurIntensity = isDark
    ? floatingBottomSheetGlassMetrics.darkBlurIntensity
    : floatingBottomSheetGlassMetrics.blurIntensity;
  const androidBaseColor = isDark
    ? floatingBottomSheetGlassMetrics.darkAndroidFallbackColor
    : floatingBottomSheetGlassMetrics.androidFallbackColor;
  const androidOverlayColor = isDark
    ? floatingBottomSheetGlassMetrics.darkAndroidOverlayColor
    : floatingBottomSheetGlassMetrics.androidOverlayColor;
  const overlayColor = isDark
    ? floatingBottomSheetGlassMetrics.darkOverlayColor
    : floatingBottomSheetGlassMetrics.overlayColor;

  return (
    <>
      {isAndroid ? (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: isDemoMode
                ? isDark
                  ? 'rgba(32, 32, 28, 0.94)'
                  : 'rgba(248, 246, 240, 0.86)'
                : androidBaseColor,
            },
          ]}
        />
      ) : (
        <BlurView
          intensity={isDemoMode ? (isDark ? 62 : 58) : blurIntensity}
          tint={isDemoMode ? (isDark ? 'dark' : 'light') : isDark ? 'dark' : 'light'}
          style={StyleSheet.absoluteFill}
        />
      )}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: isAndroid
              ? isDemoMode
                ? isDark
                  ? 'rgba(248, 246, 240, 0.07)'
                  : 'rgba(255, 255, 255, 0.18)'
                : androidOverlayColor
              : isDemoMode
                ? isDark
                  ? 'rgba(32, 32, 28, 0.74)'
                  : 'rgba(248, 246, 240, 0.72)'
                : overlayColor,
          },
        ]}
      />
      {isDark ? (
        <>
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: floatingBottomSheetGlassMetrics.darkHighlightColor },
            ]}
          />
          <View pointerEvents="none" style={styles.topRim} />
        </>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  topRim: {
    position: 'absolute',
    top: 0,
    right: 18,
    left: 18,
    height: StyleSheet.hairlineWidth,
    backgroundColor: floatingBottomSheetGlassMetrics.darkRimColor,
  },
});
