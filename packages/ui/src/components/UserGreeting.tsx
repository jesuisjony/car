import { View, Text } from 'react-native';

type UserGreetingProps = {
  initials: string;
  greeting: string;
  name: string;
  status?: 'online' | 'offline' | 'away';
};

export function UserGreeting({
  initials,
  greeting,
  name,
  status = 'online',
}: UserGreetingProps): JSX.Element {
  return (
    <View className="flex-row items-center justify-between">
      <View className="flex-row items-center gap-3">
        <View className="size-11 items-center justify-center rounded-pill bg-brand-200">
          <Text className="text-[15px] font-bold text-primary-600">{initials}</Text>
        </View>
        <View>
          <Text className="text-sm font-medium text-gray-600">{greeting}</Text>
          <Text className="text-xl font-bold text-primary-600">{name}</Text>
        </View>
      </View>

      <View className="size-10 items-center justify-center rounded-pill border border-gray-200 bg-white">
        {status === 'online' ? (
          <View className="size-2.5 rounded-pill bg-success" />
        ) : status === 'away' ? (
          <View className="size-2.5 rounded-pill bg-warning" />
        ) : (
          <View className="size-2.5 rounded-pill bg-gray-300" />
        )}
      </View>
    </View>
  );
}
