import { Pressable, Text, View } from 'react-native';

type SegmentOption = {
  label: string;
  value: string;
};

type SegmentedControlProps = {
  options: SegmentOption[];
  value: string;
  onChange: (value: string) => void;
};

export function SegmentedControl({ options, value, onChange }: SegmentedControlProps): JSX.Element {
  return (
    <View className="h-12 flex-row rounded-[14px] bg-gray-100 p-1 dark:bg-dark-muted">
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            className={`flex-1 items-center justify-center rounded-[11px] ${
              isActive
                ? 'border border-gray-200 bg-white dark:border-dark-border dark:bg-dark-surface'
                : 'bg-transparent'
            }`}
          >
            <Text
              className={`text-[15px] ${
                isActive
                  ? 'font-bold text-gray-800 dark:text-dark-primary'
                  : 'font-semibold text-gray-600 dark:text-dark-secondary'
              }`}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
