import type { ReactNode } from 'react';
import { BlurView } from 'expo-blur';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, getPressedFeedbackStyle } from '@car/ui';

import { useTranslation } from '../i18n';
import { isStaticDemoMode } from '../lib/demoMode';
import { useAppThemeColors, useResolvedAppTheme } from '../lib/themeColors';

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
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const colors = useAppThemeColors();
  const isDark = useResolvedAppTheme() === 'dark';
  const isDemoMode = isStaticDemoMode();
  const hasHeaderSurface = true;
  const hasDemoFloatingSurface = isDemoMode && floating;
  const headerContentColor = hasDemoFloatingSurface ? '#F8F6F0' : colors.primary;

  return (
    <View pointerEvents="box-none" style={[floating ? styles.floatingLayer : null, style]}>
      <View
        style={[
          styles.shell,
          floating ? styles.floatingShell : styles.inlineShell,
          { paddingTop: safeAreaTop ? insets.top + 6 : 0 },
        ]}
      >
        {hasHeaderSurface ? (
          isAndroid ? (
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor: isDemoMode
                    ? floating
                      ? 'rgba(21, 21, 18, 0.72)'
                      : colors.headerAndroidTint
                    : floating
                      ? colors.headerAndroidFloatingTint
                      : colors.headerAndroidTint,
                },
              ]}
            />
          ) : (
            <BlurView
              intensity={hasDemoFloatingSurface ? 58 : 42}
              tint={hasDemoFloatingSurface || isDark ? 'dark' : 'light'}
              style={StyleSheet.absoluteFill}
            />
          )
        ) : null}
        {hasHeaderSurface ? (
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFillObject,
              {
                backgroundColor: hasDemoFloatingSurface
                  ? 'rgba(21, 21, 18, 0.44)'
                  : colors.headerTint,
              },
            ]}
          />
        ) : null}
        {isAndroid && hasHeaderSurface ? (
          <View
            pointerEvents="none"
            style={[StyleSheet.absoluteFillObject, { backgroundColor: colors.headerAndroidSheen }]}
          />
        ) : null}
        {floating ? (
          <View
            pointerEvents="none"
            style={[
              styles.bottomBorder,
              { borderColor: colors.border, backgroundColor: colors.border },
            ]}
          />
        ) : null}
        <View style={styles.content}>
          <Pressable
            onPress={onBackPress}
            disabled={!onBackPress}
            style={({ pressed }) => [
              styles.backButton,
              !onBackPress ? styles.backButtonDisabled : null,
              getPressedFeedbackStyle(pressed, !onBackPress),
              {
                backgroundColor: isDemoMode
                  ? hasDemoFloatingSurface
                    ? 'rgba(248, 246, 240, 0.12)'
                    : colors.headerButton
                  : isDark
                    ? colors.surface
                    : colors.headerButton,
              },
            ]}
            accessibilityLabel={t('common.back')}
            accessibilityRole="button"
            hitSlop={10}
          >
            <Icon
              name="chevronLeft"
              size={22}
              color={headerContentColor}
              preserveColor={isDemoMode}
              strokeWidth={2.7}
            />
          </Pressable>
          <Text numberOfLines={1} style={[styles.title, { color: headerContentColor }]}>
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
    borderRadius: 0,
  },
  floatingShell: {
    borderRadius: 0,
  },
  bottomBorder: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    height: StyleSheet.hairlineWidth,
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
