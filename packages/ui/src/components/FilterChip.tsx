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
      className={`h-9.5 flex-row items-center rounded-full px-3.5 ${
        active ? 'bg-primary-600' : 'border border-gray-300 bg-white'
      }`}
      style={{ height: 38 }}
    >
      <Text
        className={`text-sm font-black ${active ? 'text-white' : 'text-primary-600'}`}
        style={{ fontFamily: 'PlusJakartaSans-Black' }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
