import { View, Text } from 'react-native';

type UserGreetingProps = {
  initials: string;
  greeting: string;
  name: string;
};

export function UserGreeting({ initials, greeting, name }: UserGreetingProps): JSX.Element {
  const visibleInitials = initials === '—' ? '' : initials;

  return (
    <View className="flex-row items-center gap-3">
      <View className="size-11 items-center justify-center rounded-pill border border-gray-200 bg-accent-100 dark:border-dark-border dark:bg-dark-muted">
        <Text className="text-[15px] font-bold text-gray-800 dark:text-dark-primary">
          {visibleInitials}
        </Text>
      </View>
      <View>
        <Text className="text-sm font-medium text-gray-600 dark:text-dark-secondary">
          {greeting}
        </Text>
        <Text className="text-xl font-bold text-gray-800 dark:text-dark-primary">{name}</Text>
      </View>
    </View>
  );
}
