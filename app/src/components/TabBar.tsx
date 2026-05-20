import { BlurView } from 'expo-blur';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@car/ui';

import { triggerSelectionHaptic } from '../lib/haptics';

type TabConfig = {
  name: string;
  label: string;
  iconName: 'home' | 'car' | 'messageCircle' | 'user' | 'map';
};

type TabBarRoute = {
  key: string;
  name: string;
};

type TabBarDescriptor = {
  options: {
    tabBarAccessibilityLabel?: string;
    tabBarButtonTestID?: string;
  };
};

type TabBarProps = {
  state: {
    index: number;
    routes: TabBarRoute[];
  };
  descriptors: Record<string, TabBarDescriptor>;
  navigation: {
    emit: (event: {
      type: 'tabPress' | 'tabLongPress';
      target: string;
      canPreventDefault?: boolean;
    }) => unknown;
    navigate: (name: string) => void;
  };
};

function isDefaultPrevented(event: unknown): boolean {
  return (
    typeof event === 'object' &&
    event !== null &&
    'defaultPrevented' in event &&
    Boolean(event.defaultPrevented)
  );
}

const tabs: TabConfig[] = [
  { name: 'index', label: 'Inicio', iconName: 'home' },
  { name: 'rides', label: 'Explorar', iconName: 'map' },
  { name: 'trips', label: 'Viajes', iconName: 'car' },
  { name: 'messages', label: 'Mensajes', iconName: 'messageCircle' },
  { name: 'profile', label: 'Perfil', iconName: 'user' },
];

export function TabBar(props: TabBarProps): JSX.Element {
  const { state, descriptors, navigation } = props;
  const insets = useSafeAreaInsets();

  return (
    <View
      className="px-4 pt-2"
      style={{
        paddingBottom: Math.max(insets.bottom, 8),
        overflow: 'hidden',
        backgroundColor: 'rgba(255, 255, 255, 0.34)',
        borderTopWidth: 1,
        borderTopColor: 'rgba(255, 255, 255, 0.6)',
        shadowColor: '#111111',
        shadowOffset: { width: 0, height: -10 },
        shadowOpacity: 0.08,
        shadowRadius: 24,
        elevation: 14,
      }}
    >
      <BlurView intensity={34} tint="light" style={StyleSheet.absoluteFill} />
      <View
        className="h-16 flex-row items-center justify-around overflow-hidden rounded-3xl border border-white/70"
        style={{ backgroundColor: 'rgba(255, 255, 255, 0.28)' }}
      >
        <BlurView intensity={46} tint="light" style={StyleSheet.absoluteFill} />
        {state.routes.map((route, index) => {
          const tab = tabs.find((t) => t.name === route.name);
          if (!tab) return null;

          const isFocused = state.index === index;
          const options = descriptors[route.key]?.options ?? {};

          const onPress = (): void => {
            triggerSelectionHaptic();

            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !isDefaultPrevented(event)) {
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
              className={`h-13 flex-1 items-center justify-center gap-1 rounded-2xl ${
                isFocused ? 'bg-white/90' : 'bg-transparent'
              }`}
              style={
                isFocused
                  ? {
                      shadowColor: '#111111',
                      shadowOffset: { width: 0, height: 8 },
                      shadowOpacity: 0.08,
                      shadowRadius: 16,
                      elevation: 4,
                    }
                  : undefined
              }
            >
              <Icon
                name={tab.iconName}
                size={20}
                strokeWidth={2}
                className={isFocused ? 'text-primary-600' : 'text-gray-500'}
              />
              <Text
                numberOfLines={1}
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
