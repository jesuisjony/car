import { BlurView } from 'expo-blur';
import { Platform, StyleSheet, View } from 'react-native';

import { floatingBottomSheetGlassMetrics } from './floatingBottomSheet';

const isAndroid = Platform.OS === 'android';

export function FloatingGlassBottomSheetBackground(): JSX.Element {
  return (
    <>
      {isAndroid ? (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: floatingBottomSheetGlassMetrics.androidFallbackColor },
          ]}
        />
      ) : (
        <BlurView
          intensity={floatingBottomSheetGlassMetrics.blurIntensity}
          tint="light"
          style={StyleSheet.absoluteFill}
        />
      )}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: isAndroid
              ? floatingBottomSheetGlassMetrics.androidOverlayColor
              : floatingBottomSheetGlassMetrics.overlayColor,
          },
        ]}
      />
    </>
  );
}
