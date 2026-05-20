import type { ViewStyle } from 'react-native';

export const floatingBottomSheetMetrics = {
  horizontalInset: 16,
  minBottomGap: 10,
  cornerRadius: 30,
  paddingTop: 16,
  paddingHorizontal: 24,
  paddingBottom: 24,
} as const;

export function getFloatingBottomSheetBottomGap(bottomInset: number): number {
  return Math.max(bottomInset, floatingBottomSheetMetrics.minBottomGap);
}

export const floatingBottomSheetContainerStyle: ViewStyle = {
  borderRadius: floatingBottomSheetMetrics.cornerRadius,
  overflow: 'hidden',
};
