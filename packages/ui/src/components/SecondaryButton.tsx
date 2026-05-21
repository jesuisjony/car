import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, Text, type ViewStyle, type TextStyle } from 'react-native';

import { getPressedFeedbackStyle } from '../pressableStyle';

type SecondaryButtonSize = 'sm' | 'md' | 'lg';

type SecondaryButtonProps = PropsWithChildren<{
  label?: string;
  onPress?: () => void;
  disabled?: boolean;
  size?: SecondaryButtonSize;
  className?: string;
  textClassName?: string;
}>;

const SIZE_CLASS_NAMES: Record<SecondaryButtonSize, string> = {
  sm: 'h-10 px-4 rounded-md',
  md: 'h-12 px-6 rounded-lg',
  lg: 'h-14 px-6 rounded-xl',
};

const SIZE_TEXT_CLASS_NAMES: Record<SecondaryButtonSize, string> = {
  sm: 'text-small',
  md: 'text-body',
  lg: 'text-heading',
};

const buttonSizeStyles: Record<SecondaryButtonSize, ViewStyle> = {
  sm: { height: 40, paddingHorizontal: 16, borderRadius: 12 },
  md: { height: 48, paddingHorizontal: 24, borderRadius: 16 },
  lg: { height: 56, paddingHorizontal: 24, borderRadius: 20 },
};

const textSizeStyles: Record<SecondaryButtonSize, TextStyle> = {
  sm: { fontSize: 14, lineHeight: 20 },
  md: { fontSize: 16, lineHeight: 24 },
  lg: { fontSize: 20, lineHeight: 27 },
};

function joinClasses(...classNames: Array<string | undefined>): string {
  return classNames.filter(Boolean).join(' ');
}

export function SecondaryButton({
  children,
  label,
  onPress,
  disabled = false,
  size = 'md',
  className,
  textClassName,
}: SecondaryButtonProps): JSX.Element {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.buttonBase,
        buttonSizeStyles[size],
        disabled ? styles.buttonDisabled : null,
        getPressedFeedbackStyle(pressed, disabled),
      ]}
      className={joinClasses(
        'items-center justify-center border border-gray-200 bg-surface active:bg-gray-50',
        'disabled:bg-muted disabled:border-gray-200',
        SIZE_CLASS_NAMES[size],
        className,
      )}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
    >
      <Text
        style={[styles.textBase, textSizeStyles[size], disabled ? styles.textDisabled : null]}
        className={joinClasses(
          'text-center font-semibold text-gray-800',
          'disabled:text-gray-400',
          SIZE_TEXT_CLASS_NAMES[size],
          textClassName,
        )}
      >
        {children ?? label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  buttonBase: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E3D9',
    backgroundColor: '#FFFFFF',
  },
  buttonDisabled: {
    backgroundColor: '#F4F2EE',
  },
  textBase: {
    color: '#1C1C1C',
    textAlign: 'center',
    fontWeight: '600',
  },
  textDisabled: {
    color: '#8A8A8A',
  },
});
