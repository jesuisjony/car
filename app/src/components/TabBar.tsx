import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, getPressedFeedbackStyle } from '@car/ui';

import { triggerNavItemHaptic } from '../lib/haptics';
import { tDynamic } from '../i18n';
import { useAppThemeColors, useResolvedAppTheme } from '../lib/themeColors';
import { GlassSurface } from './GlassChrome';
import { webAppContentFrameStyle } from './layout/WebAppFrame';

type TabConfig = {
  name: string;
  labelKey: string;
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
  { name: 'index', labelKey: 'tabs.home', iconName: 'home' },
  { name: 'explore', labelKey: 'tabs.explore', iconName: 'map' },
  { name: 'trips', labelKey: 'tabs.trips', iconName: 'car' },
  { name: 'messages', labelKey: 'tabs.messages', iconName: 'messageCircle' },
  { name: 'profile', labelKey: 'tabs.profile', iconName: 'user' },
];

export function TabBar(props: TabBarProps): JSX.Element {
  const { state, descriptors, navigation } = props;
  const insets = useSafeAreaInsets();
  const colors = useAppThemeColors();
  const isDark = useResolvedAppTheme() === 'dark';
  // tDynamic is used for dynamic tab labels during extraction phase

  return (
    <View
      pointerEvents="box-none"
      className="px-4 pt-2"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: -12,
        alignItems: 'center',
        paddingBottom: Math.max(insets.bottom, 8),
        backgroundColor: 'transparent',
      }}
    >
      <View style={webAppContentFrameStyle}>
        <GlassSurface
          className="h-16 flex-row items-center justify-around overflow-hidden rounded-3xl border border-white/70 dark:border-dark-border"
          fallbackColor={isDark ? 'rgba(32, 32, 28, 0.94)' : 'rgba(244, 241, 234, 0.94)'}
          intensity={50}
          overlayColor={isDark ? 'rgba(248, 246, 240, 0.04)' : 'rgba(255, 255, 255, 0.04)'}
          style={[styles.tabPill, { shadowColor: colors.action }]}
        >
          {state.routes.map((route, index) => {
            const tab = tabs.find((t) => t.name === route.name);
            if (!tab) return null;

            const isFocused = state.index === index;
            const options = descriptors[route.key]?.options ?? {};

            const onPress = (): void => {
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
                onPressIn={triggerNavItemHaptic}
                onPress={onPress}
                onLongPress={onLongPress}
                className="h-13 flex-1 items-center justify-center gap-1 rounded-2xl"
                style={({ pressed }) => [
                  styles.tabItem,
                  isFocused ? (isDark ? styles.tabItemActiveDark : styles.tabItemActive) : null,
                  getPressedFeedbackStyle(pressed),
                ]}
              >
                <View style={styles.tabItemContent}>
                  <View style={styles.tabIconSlot}>
                    <Icon
                      name={tab.iconName}
                      size={20}
                      strokeWidth={2}
                      color={isFocused ? colors.primary : colors.iconSecondary}
                      className={
                        isFocused
                          ? 'text-primary-600 dark:text-dark-primary'
                          : 'text-gray-500 dark:text-dark-tertiary'
                      }
                    />
                  </View>
                  <Text
                    numberOfLines={1}
                    className={`text-xs ${
                      isFocused
                        ? 'font-bold text-primary-600 dark:text-dark-primary'
                        : 'font-semibold text-gray-800 dark:text-dark-secondary'
                    }`}
                    style={styles.tabLabel}
                  >
                    {tDynamic(tab.labelKey)}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </GlassSurface>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tabPill: {
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 14,
  },
  tabItem: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  tabItemActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderColor: 'rgba(255, 255, 255, 0.9)',
  },
  tabItemActiveDark: {
    backgroundColor: 'rgba(248, 246, 240, 0.1)',
    borderColor: 'rgba(248, 246, 240, 0.12)',
  },
  tabItemContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconSlot: {
    width: 24,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    textAlign: 'center',
  },
});
