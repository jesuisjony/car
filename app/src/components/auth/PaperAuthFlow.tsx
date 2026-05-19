import type { PropsWithChildren, ReactNode } from 'react';
import { useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { KeyboardTypeOptions, TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@car/ui';

export const authColors = {
  app: '#F8F6F0',
  surface: '#FFFFFF',
  muted: '#F1EFE7',
  subtle: '#FAF9F5',
  border: '#E5E3D9',
  disabledBorder: '#D6D2C8',
  primary: '#1C1C1C',
  secondary: '#555555',
  tertiary: '#8A8A8A',
  action: '#111111',
  accent: '#ECF39E',
  accentBorder: '#DDE884',
  error: '#9F2D20',
};

type AuthScreenProps = PropsWithChildren<{
  footer?: ReactNode;
  scroll?: boolean;
}>;

export function AuthScreen({ children, footer, scroll = false }: AuthScreenProps): JSX.Element {
  const insets = useSafeAreaInsets();
  const contentStyle = {
    paddingTop: insets.top + 18,
    paddingBottom: Math.max(insets.bottom, 16) + 24,
    paddingHorizontal: 24,
    gap: 24,
    flexGrow: 1,
  };

  if (scroll) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={contentStyle}>
        {children}
        {footer}
      </ScrollView>
    );
  }

  return (
    <View style={[styles.screen, contentStyle]}>
      {children}
      <View style={styles.spacer} />
      {footer}
    </View>
  );
}

type AuthHeaderProps = {
  stepText?: string;
  onBackPress?: () => void;
};

export function PaperAuthHeader({ stepText, onBackPress }: AuthHeaderProps): JSX.Element {
  return (
    <View style={styles.header}>
      <Pressable onPress={onBackPress} style={styles.backButton} accessibilityRole="button">
        <Icon name="chevronLeft" size={22} color={authColors.primary} strokeWidth={2.5} />
      </Pressable>
      {stepText ? (
        <Text style={styles.stepText}>{stepText}</Text>
      ) : (
        <View style={styles.headerSpacer} />
      )}
    </View>
  );
}

type AuthTitleBlockProps = {
  title: string;
  subtitle: string;
  compact?: boolean;
};

export function AuthTitleBlock({ title, subtitle, compact }: AuthTitleBlockProps): JSX.Element {
  return (
    <View style={[styles.titleBlock, compact ? styles.titleBlockCompact : null]}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  );
}

export function AuthProgressBar({ step, total }: { step: number; total: number }): JSX.Element {
  const progress = Math.max(0, Math.min(1, step / total));

  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
    </View>
  );
}

type AuthButtonProps = PropsWithChildren<{
  onPress?: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
  leading?: ReactNode;
}>;

export function AuthButton({
  children,
  onPress,
  disabled,
  variant = 'primary',
  leading,
}: AuthButtonProps): JSX.Element {
  const isSecondary = variant === 'secondary';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={[
        styles.button,
        isSecondary ? styles.secondaryButton : styles.primaryButton,
        disabled ? styles.disabledButton : null,
      ]}
    >
      {leading}
      <Text style={[styles.buttonText, isSecondary ? styles.secondaryButtonText : null]}>
        {children}
      </Text>
    </Pressable>
  );
}

export function AuthDivider(): JSX.Element {
  return (
    <View style={styles.dividerRow}>
      <View style={styles.dividerLine} />
      <Text style={styles.dividerText}>O</Text>
      <View style={styles.dividerLine} />
    </View>
  );
}

type AuthInputProps = {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  keyboardType?: KeyboardTypeOptions;
  secureTextEntry?: boolean;
  autoCapitalize?: TextInputProps['autoCapitalize'];
  maxLength?: number;
  textAlign?: TextInputProps['textAlign'];
};

export function AuthInput({
  value,
  onChangeText,
  placeholder,
  keyboardType,
  secureTextEntry,
  autoCapitalize,
  maxLength,
  textAlign,
}: AuthInputProps): JSX.Element {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      autoCapitalize={autoCapitalize}
      keyboardType={keyboardType}
      secureTextEntry={secureTextEntry}
      placeholder={placeholder}
      placeholderTextColor={authColors.tertiary}
      maxLength={maxLength}
      textAlign={textAlign}
      style={[styles.input, textAlign === 'center' ? styles.centeredInput : null]}
    />
  );
}

type AuthCodeInputProps = {
  value: string;
  onChangeText: (value: string) => void;
  length?: number;
  testID?: string;
};

export function AuthCodeInput({
  value,
  onChangeText,
  length = 6,
  testID,
}: AuthCodeInputProps): JSX.Element {
  const inputRef = useRef<TextInput>(null);
  const characters = Array.from({ length }, (_, index) => value[index] ?? '');

  return (
    <Pressable
      onPress={() => inputRef.current?.focus()}
      style={styles.codeInputWrap}
      accessibilityRole="button"
    >
      {characters.map((character, index) => (
        <View key={`${index}-${character}`} style={styles.codeBox}>
          <Text style={styles.codeText}>{character}</Text>
        </View>
      ))}
      <TextInput
        ref={inputRef}
        testID={testID}
        value={value}
        onChangeText={onChangeText}
        keyboardType="number-pad"
        maxLength={length}
        style={styles.hiddenCodeInput}
        caretHidden
      />
    </Pressable>
  );
}

export function AuthErrorMessage({ children }: PropsWithChildren): JSX.Element {
  return <Text style={styles.errorText}>{children}</Text>;
}

export function AuthNotice({ children }: PropsWithChildren): JSX.Element {
  return (
    <View style={styles.notice}>
      <Text style={styles.noticeText}>{children}</Text>
    </View>
  );
}

export function AuthLogoMark(): JSX.Element {
  return (
    <View style={styles.logoMark}>
      <Text style={styles.logoText}>C</Text>
    </View>
  );
}

export function AuthMiniMark({ label }: { label: string }): JSX.Element {
  return (
    <View style={styles.miniMark}>
      <Text style={styles.miniMarkText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: authColors.app,
  },
  spacer: {
    flex: 1,
  },
  header: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: authColors.border,
    borderRadius: 10,
    backgroundColor: authColors.surface,
  },
  stepText: {
    color: authColors.tertiary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '900',
  },
  headerSpacer: {
    width: 40,
  },
  titleBlock: {
    gap: 8,
    paddingTop: 6,
  },
  titleBlockCompact: {
    paddingTop: 24,
  },
  title: {
    color: authColors.primary,
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '900',
  },
  subtitle: {
    color: authColors.secondary,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700',
  },
  progressTrack: {
    height: 3,
    overflow: 'hidden',
    borderRadius: 999,
    backgroundColor: authColors.border,
  },
  progressFill: {
    height: 3,
    borderRadius: 999,
    backgroundColor: authColors.action,
  },
  button: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 18,
    borderRadius: 16,
  },
  primaryButton: {
    backgroundColor: authColors.action,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: authColors.border,
    backgroundColor: authColors.surface,
  },
  disabledButton: {
    opacity: 0.42,
  },
  buttonText: {
    color: authColors.surface,
    textAlign: 'center',
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
  },
  secondaryButtonText: {
    color: authColors.primary,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: authColors.border,
  },
  dividerText: {
    color: authColors.tertiary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '900',
  },
  input: {
    height: 60,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: authColors.action,
    borderRadius: 16,
    backgroundColor: authColors.surface,
    color: authColors.primary,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '900',
  },
  centeredInput: {
    letterSpacing: 8,
  },
  codeInputWrap: {
    position: 'relative',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  codeBox: {
    width: 48,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: authColors.action,
    borderRadius: 12,
    backgroundColor: authColors.surface,
  },
  codeText: {
    color: authColors.primary,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '900',
  },
  hiddenCodeInput: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0,
  },
  errorText: {
    color: authColors.error,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  notice: {
    padding: 16,
    borderWidth: 1,
    borderColor: authColors.accentBorder,
    borderRadius: 20,
    backgroundColor: authColors.accent,
  },
  noticeText: {
    color: authColors.primary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '900',
  },
  logoMark: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 26,
    backgroundColor: authColors.action,
  },
  logoText: {
    color: authColors.surface,
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '900',
  },
  miniMark: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: authColors.border,
    borderRadius: 999,
    backgroundColor: authColors.subtle,
  },
  miniMarkText: {
    color: authColors.primary,
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '900',
  },
});
