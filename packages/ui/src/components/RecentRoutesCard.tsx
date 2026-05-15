import { Pressable, Text, View } from 'react-native';

import { SectionHeader } from './SectionHeader';

type RouteItem = {
  id: string;
  from: string;
  to: string;
  subtitle: string;
  price: string;
};

type RecentRoutesCardProps = {
  routes: RouteItem[];
  onViewAllPress?: () => void;
  onRoutePress?: (route: RouteItem) => void;
};

export function RecentRoutesCard({
  routes,
  onViewAllPress,
  onRoutePress,
}: RecentRoutesCardProps): JSX.Element {
  return (
    <View className="gap-stack">
      <SectionHeader
        title="Rutas recientes"
        actionLabel="Ver todas"
        onActionPress={onViewAllPress}
      />

      <View className="gap-stack-sm rounded-[20px] border border-gray-200 bg-surface p-card shadow-card">
        {routes.map((route, index) => (
          <Pressable key={route.id} onPress={() => onRoutePress?.(route)} className="gap-stack-sm">
            <View className="flex-row items-center justify-between">
              <View className="flex-1 gap-0.5">
                <Text className="text-base font-bold text-primary-600">
                  {route.from} → {route.to}
                </Text>
                <Text className="text-[13px] font-medium text-gray-600">{route.subtitle}</Text>
              </View>
              <Text className="text-base font-bold text-peach-600">{route.price}</Text>
            </View>
            {index < routes.length - 1 ? <View className="h-px bg-gray-200" /> : null}
          </Pressable>
        ))}
      </View>
    </View>
  );
}
