import type { ReactNode } from 'react';
import { BlurView } from 'expo-blur';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, getPressedFeedbackStyle } from '@car/ui';

import { useAppThemeColors, useResolvedAppTheme } from '../lib/themeColors';

const headerColors = {
  primary: '#1C1C1C',
  border: 'rgba(229, 227, 217, 0.82)',
  tint: 'rgba(248, 246, 240, 0.42)',
  androidTint: 'rgba(248, 246, 240, 0.78)',
  androidFloatingTint: 'rgba(248, 246, 240, 0.72)',
  button: 'rgba(255, 255, 255, 0.86)',
  hairline: 'rgba(255, 255, 255, 0.68)',
};

const isAndroid = Platform.OS === 'android';

type AppHeaderProps = {
  title?: string;
  onBackPress?: () => void;
  rightSlot?: ReactNode;
  safeAreaTop?: boolean;
  floating?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function AppHeader({
  title,
  onBackPress,
  rightSlot,
  safeAreaTop = false,
  floating = false,
  style,
}: AppHeaderProps): JSX.Element {
  const insets = useSafeAreaInsets();
  const colors = useAppThemeColors();
  const isDark = useResolvedAppTheme() === 'dark';

  return (
    <View pointerEvents="box-none" style={[floating ? styles.floatingLayer : null, style]}>
      <View
        style={[
          styles.shell,
          floating ? styles.floatingShell : styles.inlineShell,
          { paddingTop: safeAreaTop ? insets.top + 6 : 0 },
        ]}
      >
        {isAndroid ? (
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              isDark
                ? floating
                  ? styles.androidFloatingTintDark
                  : styles.androidTintDark
                : floating
                  ? styles.androidFloatingTint
                  : styles.androidTint,
            ]}
          />
        ) : (
          <BlurView
            intensity={42}
            tint={isDark ? 'dark' : 'light'}
            style={StyleSheet.absoluteFill}
          />
        )}
        <View
          pointerEvents="none"
          style={
            isAndroid
              ? isDark
                ? styles.androidSheenDark
                : styles.androidSheen
              : isDark
                ? styles.tintDark
                : styles.tint
          }
        />
        <View
          pointerEvents="none"
          style={[
            floating ? styles.bottomBorder : styles.inlineBorder,
            { borderColor: colors.border, backgroundColor: floating ? colors.border : undefined },
          ]}
        />
        <View style={styles.content}>
          <Pressable
            onPress={onBackPress}
            disabled={!onBackPress}
            style={({ pressed }) => [
              styles.backButton,
              !onBackPress ? styles.backButtonDisabled : null,
              getPressedFeedbackStyle(pressed, !onBackPress),
              {
                borderColor: colors.border,
                backgroundColor: isDark ? colors.surface : headerColors.button,
              },
            ]}
            accessibilityLabel="Volver"
            accessibilityRole="button"
            hitSlop={10}
          >
            <Icon name="chevronLeft" size={22} color={colors.primary} strokeWidth={2.7} />
          </Pressable>
          <Text numberOfLines={1} style={[styles.title, { color: colors.primary }]}>
            {title}
          </Text>
          <View style={styles.rightSlot}>{rightSlot}</View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  floatingLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    left: 0,
    zIndex: 30,
  },
  shell: {
    minHeight: 52,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    paddingBottom: 10,
    paddingHorizontal: 20,
  },
  inlineShell: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: headerColors.hairline,
    borderRadius: 22,
  },
  floatingShell: {
    borderRadius: 0,
  },
  tint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: headerColors.tint,
  },
  tintDark: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(21, 21, 18, 0.28)',
  },
  androidTint: {
    backgroundColor: headerColors.androidTint,
  },
  androidTintDark: {
    backgroundColor: 'rgba(32, 32, 28, 0.82)',
  },
  androidFloatingTint: {
    backgroundColor: headerColors.androidFloatingTint,
  },
  androidFloatingTintDark: {
    backgroundColor: 'rgba(21, 21, 18, 0.82)',
  },
  androidSheen: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  androidSheenDark: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(248, 246, 240, 0.04)',
  },
  bottomBorder: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: headerColors.hairline,
  },
  inlineBorder: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: headerColors.hairline,
    borderRadius: 22,
  },
  content: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    borderWidth: 1,
    borderRadius: 20,
  },
  backButtonDisabled: {
    opacity: 0.56,
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '900',
  },
  rightSlot: {
    minWidth: 40,
    minHeight: 40,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});
