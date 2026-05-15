import { Pressable, Text, View } from 'react-native';

type SectionHeaderProps = {
  title: string;
  actionLabel?: string;
  onActionPress?: () => void;
};

export function SectionHeader({
  title,
  actionLabel,
  onActionPress,
}: SectionHeaderProps): JSX.Element {
  return (
    <View className="flex-row items-center justify-between">
      <Text className="text-lg font-bold text-primary-600">{title}</Text>
      {actionLabel ? (
        <Pressable onPress={onActionPress}>
          <Text className="text-sm font-semibold text-brand-700">{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
