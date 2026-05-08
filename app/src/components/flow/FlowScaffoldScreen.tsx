import { Link } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { Pressable, Text, View } from 'react-native';

import { PrimaryButton } from '@car/ui';

type FlowScaffoldScreenProps = PropsWithChildren<{
  eyebrow?: string;
  title: string;
  description?: string;
  nextHref?: string;
  nextLabel?: string;
  backHref?: string;
  backLabel?: string;
  footerNote?: string;
}>;

export function FlowScaffoldScreen({
  eyebrow,
  title,
  description,
  nextHref,
  nextLabel = 'Continuar',
  backHref,
  backLabel = 'Volver',
  footerNote,
  children,
}: FlowScaffoldScreenProps): JSX.Element {
  return (
    <View className="flex-1 justify-between bg-cream-50 px-6 py-8">
      <View>
        {eyebrow ? (
          <Text className="text-xs font-semibold uppercase tracking-wide text-primary-500">
            {eyebrow}
          </Text>
        ) : null}
        <Text className="mt-3 text-3xl font-bold text-primary-900">{title}</Text>
        {description ? (
          <Text className="mt-3 text-base leading-6 text-gray-600">{description}</Text>
        ) : null}
        <View className="mt-8 gap-3">{children}</View>
      </View>

      <View className="gap-3 pb-4">
        {nextHref ? (
          <Link href={nextHref} asChild>
            <PrimaryButton>{nextLabel}</PrimaryButton>
          </Link>
        ) : null}

        {backHref ? (
          <Link href={backHref} asChild>
            <Pressable className="rounded-xl border border-primary-200 bg-white px-4 py-3">
              <Text className="text-center font-semibold text-primary-900">{backLabel}</Text>
            </Pressable>
          </Link>
        ) : null}

        {footerNote ? (
          <Text className="text-center text-xs text-gray-500">{footerNote}</Text>
        ) : null}
      </View>
    </View>
  );
}
