import type { DesignTokenSet } from '@car/ui';
import { paperAuthColors } from '@car/ui';
import type { PropsWithChildren, ReactNode } from 'react';
import { createContext, useContext, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { KeyboardTypeOptions, TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { tDynamic } from '../../i18n';
import { useAppThemeColors } from '../../lib/themeColors';
import { AppHeader } from '../AppHeader';

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

export const authColors = paperAuthColors;

type AuthFlowThemeContextValue = {
  colors: DesignTokenSet;
  styles: ReturnType<typeof createAuthFlowStyles>;
};

const AuthFlowThemeContext = createContext<AuthFlowThemeContextValue | null>(null);

function useAuthFlowTheme(): AuthFlowThemeContextValue {
  const context = useContext(AuthFlowThemeContext);
  if (!context) {
    throw new Error('AuthFlowThemeProvider is required');
  }
  return context;
}

export function AuthFlowThemeProvider({ children }: PropsWithChildren): JSX.Element {
  const colors = useAppThemeColors();
  const value = useMemo(
    () => ({
      colors,
      styles: createAuthFlowStyles(colors),
    }),
    [colors],
  );

  return <AuthFlowThemeContext.Provider value={value}>{children}</AuthFlowThemeContext.Provider>;
}

type AuthScreenProps = PropsWithChildren<{
  footer?: ReactNode;
  scroll?: boolean;
}>;

export function AuthScreen({ children, footer, scroll = false }: AuthScreenProps): JSX.Element {
  const { styles } = useAuthFlowTheme();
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
  return <AppHeader title={stepText} onBackPress={onBackPress} />;
}

type AuthTitleBlockProps = {
  title: string;
  subtitle: string;
  compact?: boolean;
};

export function AuthTitleBlock({ title, subtitle, compact }: AuthTitleBlockProps): JSX.Element {
  const { styles } = useAuthFlowTheme();
  return (
    <View style={[styles.titleBlock, compact ? styles.titleBlockCompact : null]}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  );
}

export function AuthProgressBar({ step, total }: { step: number; total: number }): JSX.Element {
  const { styles } = useAuthFlowTheme();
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
  testID?: string;
}>;

export function AuthButton({
  children,
  onPress,
  disabled,
  variant = 'primary',
  leading,
  testID,
}: AuthButtonProps): JSX.Element {
  const { styles } = useAuthFlowTheme();
  const isSecondary = variant === 'secondary';

  return (
    <Pressable
      testID={testID}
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
  const { styles } = useAuthFlowTheme();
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
  testID?: string;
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
  testID,
}: AuthInputProps): JSX.Element {
  const { styles, colors } = useAuthFlowTheme();
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const iconScale = useRef(new Animated.Value(1)).current;

  const handleVisibilityPress = (): void => {
    Animated.sequence([
      Animated.timing(iconScale, {
        toValue: 0.84,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.spring(iconScale, {
        toValue: 1,
        friction: 4,
        tension: 180,
        useNativeDriver: true,
      }),
    ]).start();
    setIsPasswordVisible((currentValue) => !currentValue);
  };

  if (secureTextEntry) {
    return (
      <View style={styles.inputFrame}>
        <TextInput
          testID={testID}
          value={value}
          onChangeText={onChangeText}
          autoCapitalize={autoCapitalize}
          keyboardType={keyboardType}
          secureTextEntry={!isPasswordVisible}
          placeholder={placeholder}
          placeholderTextColor={colors.tertiary}
          maxLength={maxLength}
          textAlign={textAlign}
          style={[styles.inputInFrame, textAlign === 'center' ? styles.centeredInput : null]}
        />
        <Pressable
          testID={testID ? `${testID}-visibility-toggle` : undefined}
          onPress={handleVisibilityPress}
          accessibilityRole="button"
          accessibilityLabel={
            isPasswordVisible ? tDynamic('auth.hidePassword') : tDynamic('auth.showPassword')
          }
          accessibilityState={{ selected: isPasswordVisible }}
          hitSlop={10}
          style={styles.visibilityButton}
        >
          <Animated.View style={[styles.visibilityIcon, { transform: [{ scale: iconScale }] }]}>
            {isPasswordVisible ? (
              <AuthEyeOffIcon color={colors.secondary} />
            ) : (
              <AuthEyeIcon color={colors.secondary} />
            )}
          </Animated.View>
        </Pressable>
      </View>
    );
  }

  return (
    <TextInput
      testID={testID}
      value={value}
      onChangeText={onChangeText}
      autoCapitalize={autoCapitalize}
      keyboardType={keyboardType}
      secureTextEntry={secureTextEntry}
      placeholder={placeholder}
      placeholderTextColor={colors.tertiary}
      maxLength={maxLength}
      textAlign={textAlign}
      style={[styles.input, textAlign === 'center' ? styles.centeredInput : null]}
    />
  );
}

function AuthEyeIcon({ color }: { color: string }): JSX.Element {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path
        d="M2.25 12s3.55-6.25 9.75-6.25S21.75 12 21.75 12 18.2 18.25 12 18.25 2.25 12 2.25 12Z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M12 15.25a3.25 3.25 0 1 0 0-6.5 3.25 3.25 0 0 0 0 6.5Z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function AuthEyeOffIcon({ color }: { color: string }): JSX.Element {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path d="M3.25 3.25 20.75 20.75" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      <Path
        d="M9.4 5.95A9.06 9.06 0 0 1 12 5.57c6.18 0 9.75 6.25 9.75 6.25a16.43 16.43 0 0 1-3.05 3.74"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M14.3 14.12a3.25 3.25 0 0 1-4.42-4.42"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M6.65 7.62C3.85 9.5 2.25 12 2.25 12S5.8 18.25 12 18.25c1.6 0 3.04-.42 4.31-1.04"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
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
  const { styles } = useAuthFlowTheme();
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
        onChangeText={(nextValue) => {
          onChangeText(digitsOnly(nextValue).slice(0, length));
        }}
        keyboardType="number-pad"
        inputMode="numeric"
        maxLength={length}
        style={styles.hiddenCodeInput}
        caretHidden
      />
    </Pressable>
  );
}

export function AuthErrorMessage({ children }: PropsWithChildren): JSX.Element {
  const { styles } = useAuthFlowTheme();
  return <Text style={styles.errorText}>{children}</Text>;
}

export function AuthNotice({ children }: PropsWithChildren): JSX.Element {
  const { styles } = useAuthFlowTheme();
  return (
    <View style={styles.notice}>
      <Text style={styles.noticeText}>{children}</Text>
    </View>
  );
}

export function AuthLogoMark(): JSX.Element {
  const { styles } = useAuthFlowTheme();
  return (
    <View style={styles.logoMark}>
      <Text style={styles.logoText}>C</Text>
    </View>
  );
}

export function AuthMiniMark({ label }: { label: string }): JSX.Element {
  const { styles } = useAuthFlowTheme();
  return (
    <View style={styles.miniMark}>
      <Text style={styles.miniMarkText}>{label}</Text>
    </View>
  );
}

export function AuthAppleIcon({ inverted = false }: { inverted?: boolean }): JSX.Element {
  const { colors, styles } = useAuthFlowTheme();
  const color = inverted ? colors.inverse : colors.primary;

  return (
    <View style={styles.providerIcon}>
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Path
          fill={color}
          d="M16.365 12.445c-.02-2.242 1.833-3.318 1.918-3.371-1.046-1.529-2.674-1.74-3.254-1.764-1.386-.14-2.707.816-3.41.816-.703 0-1.79-.796-2.942-.775-1.512.022-2.908.88-3.685 2.232-1.57 2.721-.401 6.752 1.129 8.963.748 1.081 1.639 2.295 2.809 2.251 1.126-.044 1.55-.729 2.91-.729 1.36 0 1.742.729 2.932.707 1.215-.021 1.983-1.1 2.725-2.185.86-1.258 1.214-2.476 1.235-2.539-.027-.008-2.367-.908-2.387-3.606Z"
        />
        <Path
          fill={color}
          d="M14.122 5.848c.621-.753 1.041-1.8.927-2.848-.895.036-1.978.597-2.62 1.349-.575.666-1.079 1.731-.942 2.752.998.078 2.014-.51 2.635-1.253Z"
        />
      </Svg>
    </View>
  );
}

export function AuthGoogleIcon(): JSX.Element {
  const { styles } = useAuthFlowTheme();

  return (
    <View style={styles.providerIcon}>
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Path
          fill="#4285F4"
          d="M21.805 12.23c0-.71-.064-1.392-.183-2.046H12v3.874h5.498a4.703 4.703 0 0 1-2.041 3.085v2.56h3.3c1.932-1.78 3.048-4.404 3.048-7.473Z"
        />
        <Path
          fill="#34A853"
          d="M12 22.2c2.76 0 5.072-.915 6.763-2.496l-3.3-2.56c-.915.614-2.085.977-3.463.977-2.66 0-4.915-1.795-5.72-4.207H2.869v2.64A10.2 10.2 0 0 0 12 22.2Z"
        />
        <Path
          fill="#FBBC04"
          d="M6.28 13.914A6.13 6.13 0 0 1 5.96 12c0-.664.114-1.31.32-1.914v-2.64H2.869A10.2 10.2 0 0 0 1.8 12c0 1.632.39 3.178 1.069 4.554l3.411-2.64Z"
        />
        <Path
          fill="#EA4335"
          d="M12 5.879c1.502 0 2.85.517 3.912 1.531l2.934-2.934C17.067 2.82 14.754 1.8 12 1.8A10.2 10.2 0 0 0 2.869 7.446l3.411 2.64C7.085 7.674 9.34 5.88 12 5.88Z"
        />
      </Svg>
    </View>
  );
}

function createAuthFlowStyles(colors: DesignTokenSet) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.app,
    },
    spacer: {
      flex: 1,
    },
    titleBlock: {
      gap: 8,
      paddingTop: 6,
    },
    titleBlockCompact: {
      paddingTop: 24,
    },
    title: {
      color: colors.primary,
      fontSize: 34,
      lineHeight: 40,
      fontWeight: '900',
    },
    subtitle: {
      color: colors.secondary,
      fontSize: 15,
      lineHeight: 22,
      fontWeight: '700',
    },
    progressTrack: {
      height: 3,
      overflow: 'hidden',
      borderRadius: 999,
      backgroundColor: colors.border,
    },
    progressFill: {
      height: 3,
      borderRadius: 999,
      backgroundColor: colors.action,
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
      backgroundColor: colors.action,
    },
    secondaryButton: {
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    disabledButton: {
      opacity: 0.42,
    },
    buttonText: {
      color: colors.surface,
      textAlign: 'center',
      fontSize: 16,
      lineHeight: 20,
      fontWeight: '900',
    },
    secondaryButtonText: {
      color: colors.primary,
    },
    dividerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    dividerLine: {
      flex: 1,
      height: 1,
      backgroundColor: colors.border,
    },
    dividerText: {
      color: colors.tertiary,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '900',
    },
    input: {
      height: 60,
      paddingHorizontal: 16,
      borderWidth: 1,
      borderColor: colors.action,
      borderRadius: 16,
      backgroundColor: colors.surface,
      color: colors.primary,
      fontSize: 18,
      lineHeight: 24,
      fontWeight: '900',
    },
    inputFrame: {
      minHeight: 60,
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.action,
      borderRadius: 16,
      backgroundColor: colors.surface,
    },
    inputInFrame: {
      height: 58,
      flex: 1,
      paddingLeft: 16,
      paddingRight: 8,
      color: colors.primary,
      fontSize: 18,
      lineHeight: 24,
      fontWeight: '900',
    },
    visibilityButton: {
      width: 52,
      height: 58,
      alignItems: 'center',
      justifyContent: 'center',
    },
    visibilityIcon: {
      width: 28,
      height: 28,
      alignItems: 'center',
      justifyContent: 'center',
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
      borderColor: colors.action,
      borderRadius: 12,
      backgroundColor: colors.surface,
    },
    codeText: {
      color: colors.primary,
      fontSize: 24,
      lineHeight: 30,
      fontWeight: '900',
    },
    hiddenCodeInput: {
      ...StyleSheet.absoluteFillObject,
      opacity: 0,
    },
    errorText: {
      color: colors.danger,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: '700',
    },
    notice: {
      padding: 16,
      borderWidth: 1,
      borderColor: colors.accentBorder,
      borderRadius: 20,
      backgroundColor: colors.accent,
    },
    noticeText: {
      color: colors.primary,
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
      backgroundColor: colors.action,
    },
    logoText: {
      color: colors.surface,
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
      borderColor: colors.border,
      borderRadius: 999,
      backgroundColor: colors.subtle,
    },
    providerIcon: {
      width: 28,
      height: 28,
      alignItems: 'center',
      justifyContent: 'center',
    },
    miniMarkText: {
      color: colors.primary,
      fontSize: 13,
      lineHeight: 16,
      fontWeight: '900',
    },
  });
}
