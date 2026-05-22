import type { ReactNode } from 'react';
import { BlurView } from 'expo-blur';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, getPressedFeedbackStyle } from '@car/ui';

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
              floating ? styles.androidFloatingTint : styles.androidTint,
            ]}
          />
        ) : (
          <BlurView intensity={42} tint="light" style={StyleSheet.absoluteFill} />
        )}
        <View pointerEvents="none" style={isAndroid ? styles.androidSheen : styles.tint} />
        <View pointerEvents="none" style={floating ? styles.bottomBorder : styles.inlineBorder} />
        <View style={styles.content}>
          <Pressable
            onPress={onBackPress}
            disabled={!onBackPress}
            style={({ pressed }) => [
              styles.backButton,
              !onBackPress ? styles.backButtonDisabled : null,
              getPressedFeedbackStyle(pressed, !onBackPress),
            ]}
            accessibilityLabel="Volver"
            accessibilityRole="button"
            hitSlop={10}
          >
            <Icon name="chevronLeft" size={22} color={headerColors.primary} strokeWidth={2.7} />
          </Pressable>
          <Text numberOfLines={1} style={styles.title}>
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
  androidTint: {
    backgroundColor: headerColors.androidTint,
  },
  androidFloatingTint: {
    backgroundColor: headerColors.androidFloatingTint,
  },
  androidSheen: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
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
    borderColor: headerColors.border,
    borderRadius: 20,
    backgroundColor: headerColors.button,
  },
  backButtonDisabled: {
    opacity: 0.56,
  },
  title: {
    flex: 1,
    color: headerColors.primary,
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
