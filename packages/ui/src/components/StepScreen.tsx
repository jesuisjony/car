import type { PropsWithChildren, ReactNode } from 'react';
import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { InlineError } from './InlineError';
import { PrimaryButton } from './PrimaryButton';
import { SecondaryButton } from './SecondaryButton';

type StepScreenProps = PropsWithChildren<{
  eyebrow?: string;
  title: string;
  description?: string;
  primaryLabel?: string;
  nextLabel?: string;
  onPrimaryPress?: () => void;
  nextHref?: string;
  primaryDisabled?: boolean;
  primarySlot?: ReactNode;
  secondaryLabel?: string;
  backLabel?: string;
  onSecondaryPress?: () => void;
  backHref?: string;
  secondarySlot?: ReactNode;
  errorMessage?: string;
  footerNote?: string;
  headerSlot?: ReactNode;
}>;

export function StepScreen({
  eyebrow,
  title,
  description,
  primaryLabel = 'Continuar',
  nextLabel,
  onPrimaryPress,
  nextHref,
  primaryDisabled = false,
  primarySlot,
  secondaryLabel = 'Volver',
  backLabel,
  onSecondaryPress,
  backHref,
  secondarySlot,
  errorMessage,
  footerNote,
  headerSlot,
  children,
}: StepScreenProps): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const resolvedPrimaryLabel = nextLabel ?? primaryLabel;
  const resolvedSecondaryLabel = backLabel ?? secondaryLabel;

  const resolvedPrimaryPress =
    onPrimaryPress ??
    (nextHref
      ? () => {
          router.push(nextHref);
        }
      : undefined);

  const resolvedSecondaryPress =
    onSecondaryPress ??
    (backHref
      ? () => {
          router.push(backHref);
        }
      : undefined);

  return (
    <View
      className="flex-1 justify-between bg-cream-50 px-screen"
      style={{
        paddingTop: insets.top + 32,
        paddingBottom: Math.max(insets.bottom, 16) + 32,
      }}
    >
      <View className="gap-section">
        <View className="gap-stack-sm">
          {eyebrow ? (
            <Text className="text-caption font-semibold uppercase text-primary-500">{eyebrow}</Text>
          ) : null}
          {headerSlot}
          <Text className="text-title font-bold text-primary-600">{title}</Text>
          {description ? <Text className="text-body text-gray-600">{description}</Text> : null}
        </View>

        <View className="gap-stack">{children}</View>
      </View>

      <View className="gap-stack-sm">
        <InlineError message={errorMessage} />
        {primarySlot ? primarySlot : null}

        {!primarySlot && resolvedPrimaryPress ? (
          <PrimaryButton onPress={resolvedPrimaryPress} disabled={primaryDisabled}>
            {resolvedPrimaryLabel}
          </PrimaryButton>
        ) : null}

        {secondarySlot ? secondarySlot : null}

        {!secondarySlot && resolvedSecondaryPress ? (
          <SecondaryButton onPress={resolvedSecondaryPress}>
            {resolvedSecondaryLabel}
          </SecondaryButton>
        ) : null}

        {footerNote ? (
          <Text className="text-center text-caption font-medium text-gray-500">{footerNote}</Text>
        ) : null}
      </View>
    </View>
  );
}
