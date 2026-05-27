import { Pressable, Text } from 'react-native';

interface FilterChipProps {
  label: string;
  active?: boolean;
  onPress?: () => void;
}

export function FilterChip({ label, active = false, onPress }: FilterChipProps): JSX.Element {
  return (
    <Pressable
      onPress={onPress}
      className={`h-[38px] flex-row items-center rounded-full px-3.5 ${
        active
          ? 'bg-primary-700 dark:bg-dark-action'
          : 'border border-gray-200 bg-white dark:border-dark-border dark:bg-dark-surface'
      }`}
      style={{ height: 38 }}
    >
      <Text
        className={`text-sm font-semibold ${
          active ? 'text-white dark:text-dark-inverse' : 'text-gray-800 dark:text-dark-primary'
        }`}
        style={{ fontFamily: 'PlusJakartaSans-Black' }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
