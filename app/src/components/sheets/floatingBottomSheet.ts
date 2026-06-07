import type { ViewStyle } from 'react-native';

export const floatingBottomSheetMetrics = {
  horizontalInset: 14,
  minBottomGap: 10,
  cornerRadius: 30,
  paddingTop: 16,
  paddingHorizontal: 24,
  paddingBottom: 24,
} as const;

export const floatingBottomSheetGlassMetrics = {
  blurIntensity: 34,
  darkBlurIntensity: 46,
  overlayColor: 'rgba(248, 246, 240, 0.88)',
  darkOverlayColor: 'rgba(32, 32, 28, 0.78)',
  darkHighlightColor: 'rgba(248, 246, 240, 0.06)',
  darkRimColor: 'rgba(248, 246, 240, 0.10)',
  androidFallbackColor: 'rgba(248, 246, 240, 0.98)',
  androidOverlayColor: 'rgba(255, 255, 255, 0.18)',
  darkAndroidFallbackColor: 'rgba(32, 32, 28, 0.96)',
  darkAndroidOverlayColor: 'rgba(248, 246, 240, 0.07)',
  borderColor: 'rgba(229, 227, 217, 0.96)',
  darkBorderColor: 'rgba(248, 246, 240, 0.14)',
} as const;

export function getFloatingBottomSheetBottomGap(bottomInset: number): number {
  return Math.max(bottomInset, floatingBottomSheetMetrics.minBottomGap);
}

export const floatingBottomSheetContainerStyle: ViewStyle = {
  borderRadius: floatingBottomSheetMetrics.cornerRadius,
  overflow: 'hidden',
};

export const floatingBottomSheetSurfaceStyle: ViewStyle = {
  ...floatingBottomSheetContainerStyle,
  borderWidth: 1,
  borderColor: floatingBottomSheetGlassMetrics.borderColor,
  backgroundColor: 'transparent',
  shadowColor: '#000000',
  shadowOffset: { width: 0, height: 20 },
  shadowOpacity: 0.18,
  shadowRadius: 34,
  elevation: 18,
};
