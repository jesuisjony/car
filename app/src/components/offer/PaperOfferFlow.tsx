import type { PropsWithChildren, ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, getPressedFeedbackStyle, type IconName } from '@car/ui';

import { useBottomSheetAppearHaptic } from '../../lib/haptics';
import { AppHeader } from '../AppHeader';
import { FloatingGlassBottomSheetBackground } from '../sheets/FloatingGlassBottomSheetBackground';
import {
  floatingBottomSheetGlassMetrics,
  floatingBottomSheetMetrics,
  floatingBottomSheetSurfaceStyle,
  getFloatingBottomSheetBottomGap,
} from '../sheets/floatingBottomSheet';
import { useResolvedAppTheme } from '../../lib/themeColors';

import { paperOfferColors as offerColors } from '@car/ui';

export { offerColors };

type OfferScreenProps = PropsWithChildren<{
  footer?: ReactNode;
  scroll?: boolean;
  centered?: boolean;
}>;

export function OfferScreen({
  children,
  footer,
  scroll = false,
  centered,
}: OfferScreenProps): JSX.Element {
  const insets = useSafeAreaInsets();
  const contentStyle = {
    paddingTop: insets.top + 24,
    paddingHorizontal: 24,
    gap: 24,
  };
  const footerStyle = {
    paddingHorizontal: 24,
    paddingBottom: Math.max(insets.bottom, 16) + 24,
  };

  if (footer) {
    return (
      <View style={styles.screen}>
        {scroll ? (
          <ScrollView
            style={styles.scrollBody}
            contentContainerStyle={{ ...contentStyle, paddingBottom: 24 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        ) : (
          <View
            style={[
              styles.body,
              contentStyle,
              centered ? { alignItems: 'center', justifyContent: 'center' } : null,
            ]}
          >
            {children}
          </View>
        )}
        <View style={[styles.footer, footerStyle]}>{footer}</View>
      </View>
    );
  }

  const fullContentStyle = {
    ...contentStyle,
    paddingBottom: Math.max(insets.bottom, 16) + 24,
    flexGrow: 1,
  };

  if (scroll) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={fullContentStyle}>
        {children}
      </ScrollView>
    );
  }

  return (
    <View
      style={[
        styles.screen,
        fullContentStyle,
        centered ? { alignItems: 'center', justifyContent: 'center' } : null,
      ]}
    >
      {children}
    </View>
  );
}

export function OfferHeader({
  stepText,
  onBackPress,
}: {
  stepText?: string;
  onBackPress?: () => void;
}): JSX.Element {
  return <AppHeader title={stepText} onBackPress={onBackPress} />;
}

export function OfferProgressBar({ step, total }: { step: number; total: number }): JSX.Element {
  const progress = Math.max(0, Math.min(1, step / total));

  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
    </View>
  );
}

export function OfferTitleBlock({
  title,
  subtitle,
  compact,
}: {
  title: string;
  subtitle?: string;
  compact?: boolean;
}): JSX.Element {
  return (
    <View style={[styles.titleBlock, compact ? styles.compactTitleBlock : null]}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

type OfferInputProps = {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  autoCapitalize?: TextInputProps['autoCapitalize'];
  keyboardType?: TextInputProps['keyboardType'];
  maxLength?: number;
  textAlign?: TextInputProps['textAlign'];
  multiline?: boolean;
};

export function OfferInput({
  value,
  onChangeText,
  placeholder,
  autoCapitalize,
  keyboardType,
  maxLength,
  textAlign,
  multiline,
}: OfferInputProps): JSX.Element {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      autoCapitalize={autoCapitalize}
      keyboardType={keyboardType}
      maxLength={maxLength}
      textAlign={textAlign}
      multiline={multiline}
      placeholder={placeholder}
      placeholderTextColor={offerColors.tertiary}
      style={[
        styles.input,
        textAlign === 'center' ? styles.centeredInput : null,
        multiline ? styles.multilineInput : null,
      ]}
    />
  );
}

export function OfferButton({
  children,
  onPress,
  disabled,
  variant = 'primary',
}: PropsWithChildren<{
  onPress?: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
}>): JSX.Element {
  const secondary = variant === 'secondary';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        secondary ? styles.secondaryButton : styles.primaryButton,
        disabled ? styles.disabledButton : null,
        getPressedFeedbackStyle(pressed, disabled),
      ]}
    >
      <Text style={[styles.buttonText, secondary ? styles.secondaryButtonText : null]}>
        {children}
      </Text>
    </Pressable>
  );
}

export function OfferCard({
  children,
  selected,
  style,
}: PropsWithChildren<{ selected?: boolean; style?: object }>): JSX.Element {
  return (
    <View style={[styles.card, selected ? styles.selectedCard : null, style]}>{children}</View>
  );
}

export function OfferField({
  label,
  value,
  placeholder,
  iconName = 'chevronRight',
  onPress,
}: {
  label: string;
  value?: string;
  placeholder: string;
  iconName?: IconName;
  onPress?: () => void;
}): JSX.Element {
  const hasValue = Boolean(value?.trim());

  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.field}>
      <View style={styles.fieldCopy}>
        <Text style={styles.fieldLabel}>{label}</Text>
        <Text
          numberOfLines={2}
          style={[styles.fieldValue, hasValue ? null : styles.fieldPlaceholder]}
        >
          {hasValue ? value : placeholder}
        </Text>
      </View>
      <View style={styles.fieldIcon}>
        <Icon name={iconName} size={20} color={offerColors.secondary} strokeWidth={2.4} />
      </View>
    </Pressable>
  );
}

export function OfferChoice({
  title,
  description,
  selected,
  onPress,
}: {
  title: string;
  description?: string;
  selected?: boolean;
  onPress?: () => void;
}): JSX.Element {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={[styles.choice, selected ? styles.selectedCard : null]}
    >
      <View style={styles.choiceCopy}>
        <Text style={styles.choiceTitle}>{title}</Text>
        {description ? <Text style={styles.choiceDescription}>{description}</Text> : null}
      </View>
      <View style={[styles.choiceDot, selected ? styles.selectedDot : null]} />
    </Pressable>
  );
}

export function OfferBottomSheet({
  title,
  description,
  children,
  footer,
}: PropsWithChildren<{
  title: string;
  description?: string;
  footer?: ReactNode;
}>): JSX.Element {
  const insets = useSafeAreaInsets();
  const isDark = useResolvedAppTheme() === 'dark';
  const bottomGap = getFloatingBottomSheetBottomGap(insets.bottom);

  useBottomSheetAppearHaptic();

  return (
    <View style={[styles.sheetScreen, { paddingBottom: bottomGap }]}>
      <View style={styles.scrim} />
      <View style={[styles.bottomSheet, isDark ? styles.bottomSheetDark : null]}>
        <FloatingGlassBottomSheetBackground />
        <View style={styles.bottomSheetContent}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>{title}</Text>
            <Icon name="x" size={22} color={offerColors.secondary} strokeWidth={2.5} />
          </View>
          {description ? <Text style={styles.sheetDescription}>{description}</Text> : null}
          <View style={styles.sheetContent}>{children}</View>
          {footer}
        </View>
      </View>
    </View>
  );
}

export function OfferPlaceholderScreen({
  eyebrow,
  title,
  description,
  nextLabel,
  onNext,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  nextLabel?: string;
  onNext?: () => void;
}): JSX.Element {
  return (
    <OfferScreen
      footer={
        onNext && nextLabel ? <OfferButton onPress={onNext}>{nextLabel}</OfferButton> : undefined
      }
    >
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <OfferTitleBlock title={title} subtitle={description} />
    </OfferScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: offerColors.app,
  },
  scrollBody: {
    flex: 1,
    minHeight: 0,
  },
  body: {
    flex: 1,
    minHeight: 0,
  },
  footer: {
    flexShrink: 0,
    backgroundColor: offerColors.app,
  },
  progressTrack: {
    height: 3,
    width: '100%',
    overflow: 'hidden',
    borderRadius: 999,
    backgroundColor: offerColors.border,
  },
  progressFill: {
    height: 3,
    borderRadius: 999,
    backgroundColor: offerColors.action,
  },
  titleBlock: {
    gap: 8,
    marginTop: 16,
  },
  compactTitleBlock: {
    marginTop: 0,
  },
  title: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 32,
    fontWeight: '900',
    lineHeight: 38,
  },
  subtitle: {
    color: offerColors.secondary,
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 15,
    lineHeight: 23,
  },
  eyebrow: {
    alignSelf: 'flex-start',
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-ExtraBold',
    fontSize: 12,
    letterSpacing: 1.2,
    lineHeight: 16,
    textTransform: 'uppercase',
    borderRadius: 999,
    backgroundColor: offerColors.accent,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  input: {
    minHeight: 74,
    borderWidth: 1,
    borderColor: offerColors.border,
    borderRadius: 20,
    backgroundColor: offerColors.surface,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 19,
    fontWeight: '900',
    lineHeight: 24,
  },
  centeredInput: {
    textAlign: 'center',
    fontSize: 28,
    letterSpacing: 1,
  },
  multilineInput: {
    minHeight: 108,
    textAlignVertical: 'top',
  },
  button: {
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    paddingHorizontal: 18,
  },
  primaryButton: {
    backgroundColor: offerColors.action,
  },
  secondaryButton: {
    backgroundColor: offerColors.surface,
    borderWidth: 1,
    borderColor: offerColors.border,
  },
  disabledButton: {
    opacity: 0.4,
  },
  buttonText: {
    color: offerColors.surface,
    fontFamily: 'PlusJakartaSans-ExtraBold',
    fontSize: 16,
    lineHeight: 20,
  },
  secondaryButtonText: {
    color: offerColors.primary,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: offerColors.border,
    backgroundColor: offerColors.surface,
    padding: 16,
  },
  selectedCard: {
    borderColor: offerColors.action,
    borderWidth: 1.5,
  },
  field: {
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: offerColors.border,
    backgroundColor: offerColors.surface,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  fieldCopy: {
    minWidth: 0,
    flex: 1,
    gap: 4,
  },
  fieldLabel: {
    color: offerColors.tertiary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.8,
    lineHeight: 15,
    textTransform: 'uppercase',
  },
  fieldValue: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 19,
    fontWeight: '900',
    lineHeight: 24,
  },
  fieldPlaceholder: {
    color: offerColors.tertiary,
    fontFamily: 'PlusJakartaSans-ExtraBold',
    fontWeight: '800',
  },
  fieldIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: offerColors.muted,
  },
  choice: {
    minHeight: 70,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: offerColors.border,
    backgroundColor: offerColors.surface,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  choiceCopy: {
    flex: 1,
    gap: 4,
  },
  choiceTitle: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 16,
    fontWeight: '900',
    lineHeight: 20,
  },
  choiceDescription: {
    color: offerColors.secondary,
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 13,
    lineHeight: 17,
  },
  choiceDot: {
    width: 22,
    height: 22,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: offerColors.disabledBorder,
    backgroundColor: offerColors.surface,
  },
  selectedDot: {
    borderColor: offerColors.accentBorder,
    backgroundColor: offerColors.accent,
  },
  sheetScreen: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: floatingBottomSheetMetrics.horizontalInset,
    backgroundColor: offerColors.app,
  },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(28, 28, 28, 0.38)',
  },
  bottomSheet: {
    paddingHorizontal: floatingBottomSheetMetrics.paddingHorizontal,
    paddingTop: floatingBottomSheetMetrics.paddingTop,
    paddingBottom: floatingBottomSheetMetrics.paddingBottom,
    ...floatingBottomSheetSurfaceStyle,
  },
  bottomSheetDark: {
    borderColor: floatingBottomSheetGlassMetrics.darkBorderColor,
  },
  bottomSheetContent: {
    gap: 16,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 42,
    height: 5,
    borderRadius: 999,
    backgroundColor: '#C9C4B8',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-ExtraBold',
    fontSize: 22,
    lineHeight: 28,
  },
  sheetDescription: {
    color: offerColors.secondary,
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 15,
    lineHeight: 21,
  },
  sheetContent: {
    gap: 12,
  },
});

export const offerStyles = styles;
