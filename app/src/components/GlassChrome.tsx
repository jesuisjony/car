import { BlurView } from 'expo-blur';
import type { PropsWithChildren } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type GlassSurfaceProps = PropsWithChildren<{
  className?: string;
  intensity?: number;
  overlayColor?: string;
  style?: StyleProp<ViewStyle>;
}>;

export function GlassSurface({
  children,
  className,
  intensity = 48,
  overlayColor = 'rgba(255, 255, 255, 0.22)',
  style,
}: GlassSurfaceProps): JSX.Element {
  return (
    <View className={className} style={[styles.surface, style]}>
      <BlurView intensity={intensity} tint="light" style={StyleSheet.absoluteFill} />
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: overlayColor }]}
      />
      {children}
    </View>
  );
}

type TopGlassScrollOverlayProps = {
  height?: number;
  title?: string;
  titleTestID?: string;
};

export const topGlassChromeHeight = 44;

export function topGlassScrollPaddingTop(insetsTop: number): number {
  return insetsTop + topGlassChromeHeight + 12;
}

export function TopGlassScrollOverlay({
  height,
  title,
  titleTestID,
}: TopGlassScrollOverlayProps): JSX.Element {
  const insets = useSafeAreaInsets();
  const chromeHeight = height ?? topGlassChromeHeight;

  return (
    <View pointerEvents="none" style={[styles.topOverlay, { height: insets.top + chromeHeight }]}>
      <BlurView intensity={34} tint="light" style={StyleSheet.absoluteFill} />
      <View style={styles.topTint} />
      <View style={styles.topSheen} />
      <View style={styles.topBorder} />
      {title ? (
        <View style={[styles.topTitleRow, { height: chromeHeight }]}>
          <Text
            testID={titleTestID}
            numberOfLines={1}
            className="text-center text-[17px] font-bold text-primary-600"
            style={styles.topTitle}
          >
            {title}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  surface: {
    overflow: 'hidden',
  },
  topOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    overflow: 'hidden',
  },
  topTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(248, 246, 240, 0.16)',
  },
  topSheen: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  topBorder: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255, 255, 255, 0.52)',
  },
  topTitleRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  topTitle: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontWeight: '700',
    lineHeight: 22,
    textAlign: 'center',
  },
});
