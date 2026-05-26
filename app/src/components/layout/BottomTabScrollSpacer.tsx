import { View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const BOTTOM_TAB_SCROLL_CLEARANCE = 100;

export function getBottomTabScrollPadding(bottomInset: number, extra: number = 0): number {
  return Math.max(bottomInset, 16) + BOTTOM_TAB_SCROLL_CLEARANCE + extra;
}

type BottomTabScrollSpacerProps = {
  extra?: number;
  style?: ViewStyle;
};

export function BottomTabScrollSpacer({
  extra = 0,
  style,
}: BottomTabScrollSpacerProps): JSX.Element {
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="none"
      style={[{ height: getBottomTabScrollPadding(insets.bottom, extra) }, style]}
    />
  );
}
