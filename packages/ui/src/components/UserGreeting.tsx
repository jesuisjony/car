import { View, Text } from 'react-native';

type UserGreetingProps = {
  initials: string;
  greeting: string;
  name: string;
};

export function UserGreeting({ initials, greeting, name }: UserGreetingProps): JSX.Element {
  return (
    <View className="flex-row items-center gap-3">
      <View className="size-11 items-center justify-center rounded-pill bg-accent-100">
        <Text className="text-[15px] font-bold text-gray-800">{initials}</Text>
      </View>
      <View>
        <Text className="text-sm font-medium text-gray-600">{greeting}</Text>
        <Text className="text-xl font-bold text-gray-800">{name}</Text>
      </View>
    </View>
  );
}
