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
    <View className="h-12 flex-row rounded-[14px] bg-[#EEF3F0] p-1">
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            className={`flex-1 items-center justify-center rounded-[11px] ${
              isActive ? 'border border-gray-200 bg-white shadow-sm' : 'bg-transparent'
            }`}
          >
            <Text
              className={`text-[15px] ${
                isActive ? 'font-bold text-primary-600' : 'font-semibold text-gray-600'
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
