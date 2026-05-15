import { Pressable, Text, View } from 'react-native';

import { SectionHeader } from './SectionHeader';
import { StatusBadge } from './StatusBadge';

type UpcomingTrip = {
  id: string;
  title: string;
  subtitle: string;
  detail: string;
  price: string;
  status: string;
  statusVariant: 'success' | 'info' | 'warning' | 'default';
};

type UpcomingTripCardProps = {
  trips: UpcomingTrip[];
  onViewAllPress?: () => void;
  onTripPress?: (trip: UpcomingTrip) => void;
};

export function UpcomingTripCard({
  trips,
  onViewAllPress,
  onTripPress,
}: UpcomingTripCardProps): JSX.Element {
  return (
    <View className="gap-stack">
      <SectionHeader
        title="Próximos viajes"
        actionLabel="Ver todos"
        onActionPress={onViewAllPress}
      />

      <View className="gap-stack-sm rounded-[20px] border border-gray-200 bg-surface p-card shadow-card">
        {trips.map((trip) => (
          <Pressable key={trip.id} onPress={() => onTripPress?.(trip)} className="gap-2">
            <View className="flex-row items-center justify-between">
              <View className="flex-1 gap-0.5">
                <Text className="text-base font-bold text-primary-600">{trip.title}</Text>
                <Text className="text-[13px] font-medium text-gray-600">{trip.subtitle}</Text>
              </View>
              <StatusBadge label={trip.status} variant={trip.statusVariant} />
            </View>
            <View className="flex-row items-center justify-between">
              <Text className="text-[13px] font-semibold text-gray-600">{trip.detail}</Text>
              <Text className="text-[15px] font-bold text-primary-600">{trip.price}</Text>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
