import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, Text, type ViewStyle, type TextStyle } from 'react-native';

import { getPressedFeedbackStyle } from '../pressableStyle';

type PrimaryButtonSize = 'sm' | 'md' | 'lg';

type PrimaryButtonProps = PropsWithChildren<{
  label?: string;
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  loadingLabel?: string;
  size?: PrimaryButtonSize;
  className?: string;
  textClassName?: string;
  testID?: string;
}>;

const SIZE_CLASS_NAMES: Record<PrimaryButtonSize, string> = {
  sm: 'h-10 px-4 rounded-md',
  md: 'h-12 px-6 rounded-lg',
  lg: 'h-14 px-6 rounded-xl',
};

const SIZE_TEXT_CLASS_NAMES: Record<PrimaryButtonSize, string> = {
  sm: 'text-small',
  md: 'text-body',
  lg: 'text-heading',
};

const buttonSizeStyles: Record<PrimaryButtonSize, ViewStyle> = {
  sm: { height: 40, paddingHorizontal: 16, borderRadius: 12 },
  md: { height: 48, paddingHorizontal: 24, borderRadius: 16 },
  lg: { height: 56, paddingHorizontal: 24, borderRadius: 20 },
};

const textSizeStyles: Record<PrimaryButtonSize, TextStyle> = {
  sm: { fontSize: 14, lineHeight: 20 },
  md: { fontSize: 16, lineHeight: 24 },
  lg: { fontSize: 20, lineHeight: 27 },
};

function joinClasses(...classNames: Array<string | undefined>): string {
  return classNames.filter(Boolean).join(' ');
}

export function PrimaryButton({
  children,
  label,
  onPress,
  disabled = false,
  loading = false,
  loadingLabel,
  size = 'md',
  className,
  textClassName,
  testID,
}: PrimaryButtonProps): JSX.Element {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      testID={testID}
      style={({ pressed }) => [
        styles.buttonBase,
        buttonSizeStyles[size],
        isDisabled ? styles.buttonDisabled : null,
        getPressedFeedbackStyle(pressed, isDisabled),
      ]}
      className={joinClasses(
        'items-center justify-center bg-primary-700 shadow-button active:bg-primary-800',
        'dark:bg-dark-action dark:active:bg-dark-secondary',
        'disabled:bg-gray-200 dark:disabled:bg-dark-muted',
        SIZE_CLASS_NAMES[size],
        className,
      )}
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
    >
      <Text
        style={[styles.textBase, textSizeStyles[size], isDisabled ? styles.textDisabled : null]}
        className={joinClasses(
          'text-center font-semibold text-white',
          'dark:text-dark-inverse disabled:text-gray-400 dark:disabled:text-dark-tertiary',
          SIZE_TEXT_CLASS_NAMES[size],
          textClassName,
        )}
      >
        {loading ? (loadingLabel ?? '...') : (children ?? label)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  buttonBase: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#111111',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 3,
  },
  buttonDisabled: {
    shadowOpacity: 0,
    elevation: 0,
  },
  textBase: {
    textAlign: 'center',
    fontWeight: '600',
  },
  textDisabled: {},
});
