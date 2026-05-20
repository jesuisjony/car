import { BlurView } from 'expo-blur';
import { StyleSheet, View } from 'react-native';

import { floatingBottomSheetGlassMetrics } from './floatingBottomSheet';

export function FloatingGlassBottomSheetBackground(): JSX.Element {
  return (
    <>
      <BlurView
        intensity={floatingBottomSheetGlassMetrics.blurIntensity}
        tint="light"
        style={StyleSheet.absoluteFill}
      />
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: floatingBottomSheetGlassMetrics.overlayColor },
        ]}
      />
    </>
  );
}
