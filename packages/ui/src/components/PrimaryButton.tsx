import type { PropsWithChildren } from 'react';
import { Pressable, Text } from 'react-native';

type PrimaryButtonProps = PropsWithChildren<{
  onPress?: () => void;
}>;

export function PrimaryButton({ children, onPress }: PrimaryButtonProps): JSX.Element {
  return (
    <Pressable className="rounded-xl bg-brand-700 px-4 py-3" onPress={onPress}>
      <Text className="text-center font-semibold text-white">{children}</Text>
    </Pressable>
  );
}
