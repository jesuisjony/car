import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@car/ui';

/* eslint-disable @typescript-eslint/no-explicit-any */

type TabConfig = {
  name: string;
  label: string;
  iconName: 'home' | 'car' | 'messageCircle' | 'user' | 'map';
};

const tabs: TabConfig[] = [
  { name: 'index', label: 'Inicio', iconName: 'home' },
  { name: 'rides', label: 'Explorar', iconName: 'map' },
  { name: 'trips', label: 'Viajes', iconName: 'car' },
  { name: 'messages', label: 'Mensajes', iconName: 'messageCircle' },
  { name: 'profile', label: 'Perfil', iconName: 'user' },
];

export function TabBar(props: any): JSX.Element {
  const { state, descriptors, navigation } = props;
  const insets = useSafeAreaInsets();

  return (
    <View
      className="border-t border-gray-200 bg-white px-4 pt-2"
      style={{ paddingBottom: Math.max(insets.bottom, 8) }}
    >
      <View className="h-16 flex-row items-center justify-around">
        {state.routes.map((route: any, index: number) => {
          const tab = tabs.find((t) => t.name === route.name);
          if (!tab) return null;

          const isFocused = state.index === index;
          const { options } = descriptors[route.key];

          const onPress = (): void => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const onLongPress = (): void => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              testID={options.tabBarButtonTestID}
              onPress={onPress}
              onLongPress={onLongPress}
              className={`h-13 w-14 items-center justify-center gap-1 rounded-2xl ${
                isFocused ? 'bg-accent-100' : 'bg-transparent'
              }`}
            >
              <Icon
                name={tab.iconName}
                size={20}
                strokeWidth={2}
                className={isFocused ? 'text-primary-600' : 'text-gray-500'}
              />
              <Text
                className={`text-xs ${
                  isFocused ? 'font-bold text-primary-600' : 'font-semibold text-gray-600'
                }`}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
