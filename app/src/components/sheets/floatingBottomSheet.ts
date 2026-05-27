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
  overlayColor: 'rgba(248, 246, 240, 0.88)',
  androidFallbackColor: 'rgba(248, 246, 240, 0.98)',
  androidOverlayColor: 'rgba(255, 255, 255, 0.18)',
  borderColor: 'rgba(229, 227, 217, 0.96)',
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
};
