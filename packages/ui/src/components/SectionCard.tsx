import type { PropsWithChildren } from 'react';
import { Text, View } from 'react-native';

type SectionCardProps = PropsWithChildren<{
  title: string;
}>;

export function SectionCard({ title, children }: SectionCardProps): JSX.Element {
  return (
    <View className="rounded-2xl border border-slate-200 bg-white p-4">
      <Text className="mb-2 text-base font-semibold text-slate-900">{title}</Text>
      {children}
    </View>
  );
}
