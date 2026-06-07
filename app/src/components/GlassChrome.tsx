import { BlurView } from 'expo-blur';
import { useCallback, useState, type PropsWithChildren } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isStaticDemoMode } from '../lib/demoMode';
import { useResolvedAppTheme } from '../lib/themeColors';

type GlassSurfaceProps = PropsWithChildren<{
  className?: string;
  fallbackColor?: string;
  intensity?: number;
  overlayColor?: string;
  style?: StyleProp<ViewStyle>;
}>;

const isAndroid = Platform.OS === 'android';

export function GlassSurface({
  children,
  className,
  fallbackColor,
  intensity = 48,
  overlayColor,
  style,
}: GlassSurfaceProps): JSX.Element {
  const resolvedTheme = useResolvedAppTheme();
  const isDark = resolvedTheme === 'dark';
  const resolvedFallbackColor =
    fallbackColor ?? (isDark ? 'rgba(32, 32, 28, 0.9)' : 'rgba(248, 246, 240, 0.76)');
  const resolvedOverlayColor =
    overlayColor ?? (isDark ? 'rgba(248, 246, 240, 0.06)' : 'rgba(255, 255, 255, 0.22)');

  return (
    <View className={className} style={[styles.surface, style]}>
      {isAndroid ? (
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: resolvedFallbackColor }]}
        />
      ) : (
        <BlurView
          intensity={intensity}
          tint={isDark ? 'dark' : 'light'}
          style={StyleSheet.absoluteFill}
        />
      )}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: isAndroid ? 'transparent' : resolvedOverlayColor },
        ]}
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

export function useTopGlassScrollTitle(
  title: string | undefined,
  threshold = 24,
): {
  topGlassTitle: string | undefined;
  onTopGlassScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
} {
  const [isTitleVisible, setIsTitleVisible] = useState(false);

  const onTopGlassScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const nextIsTitleVisible = event.nativeEvent.contentOffset.y > threshold;
      setIsTitleVisible((current) =>
        current === nextIsTitleVisible ? current : nextIsTitleVisible,
      );
    },
    [threshold],
  );

  return {
    topGlassTitle: isTitleVisible ? title : undefined,
    onTopGlassScroll,
  };
}

export function TopGlassScrollOverlay({
  height,
  title,
  titleTestID,
}: TopGlassScrollOverlayProps): JSX.Element {
  const insets = useSafeAreaInsets();
  const resolvedTheme = useResolvedAppTheme();
  const isDark = resolvedTheme === 'dark';
  const isDemoMode = isStaticDemoMode();
  const chromeHeight = height ?? topGlassChromeHeight;

  return (
    <View pointerEvents="none" style={[styles.topOverlay, { height: insets.top + chromeHeight }]}>
      {isAndroid ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            isDemoMode
              ? styles.androidTopFillDemo
              : isDark
                ? styles.androidTopFillDark
                : styles.androidTopFill,
          ]}
        />
      ) : (
        <BlurView
          intensity={isDemoMode ? 58 : 34}
          tint={isDemoMode || isDark ? 'dark' : 'light'}
          style={StyleSheet.absoluteFill}
        />
      )}
      <View
        style={
          isDemoMode
            ? styles.topTintDemo
            : isAndroid
              ? isDark
                ? styles.androidTopTintDark
                : styles.androidTopTint
              : isDark
                ? styles.topTintDark
                : styles.topTint
        }
      />
      <View style={isDemoMode || isDark ? styles.topBorderDark : styles.topBorder} />
      {title ? (
        <View style={[styles.topTitleRow, { height: chromeHeight }]}>
          <Text
            testID={titleTestID}
            numberOfLines={1}
            className={
              isDemoMode
                ? 'text-center text-[17px] font-bold'
                : 'text-center text-[17px] font-bold text-primary-600 dark:text-dark-primary'
            }
            style={[styles.topTitle, isDemoMode ? styles.topTitleDemo : null]}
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
  androidTopFill: {
    backgroundColor: 'rgba(248, 246, 240, 0.74)',
  },
  androidTopFillDark: {
    backgroundColor: 'rgba(21, 21, 18, 0.82)',
  },
  androidTopFillDemo: {
    backgroundColor: 'rgba(21, 21, 18, 0.72)',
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
  topTintDark: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(21, 21, 18, 0.24)',
  },
  topTintDemo: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(21, 21, 18, 0.44)',
  },
  androidTopTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  androidTopTintDark: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(21, 21, 18, 0.44)',
  },
  topBorder: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255, 255, 255, 0.52)',
  },
  topBorderDark: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(58, 56, 48, 0.84)',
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
  topTitleDemo: {
    color: '#F8F6F0',
  },
});
