import { Pressable, Text, View } from 'react-native';

import { PrimaryButton } from './PrimaryButton';
import { RouteIndicator } from './RouteIndicator';
import { StatusBadge } from './StatusBadge';
import { Icon } from './ui/Icon';

type SearchCardProps = {
  origin: string;
  destination: string;
  originLabel?: string;
  destinationLabel?: string;
  dateLabel?: string;
  seatsLabel?: string;
  statusLabel?: string;
  onSearchPress?: () => void;
  onDatePress?: () => void;
  onSeatsPress?: () => void;
  onOriginPress?: () => void;
  onDestinationPress?: () => void;
};

export function SearchCard({
  origin,
  destination,
  originLabel = 'CIUDAD DE SALIDA',
  destinationLabel = 'CIUDAD DE DESTINO',
  dateLabel = 'Hoy',
  seatsLabel = '1 asiento',
  statusLabel = 'Disponible',
  onSearchPress,
  onDatePress,
  onSeatsPress,
  onOriginPress,
  onDestinationPress,
}: SearchCardProps): JSX.Element {
  return (
    <View className="gap-stack-sm rounded-[20px] border border-gray-200 bg-surface p-card shadow-card">
      {/* Header */}
      <View className="flex-row items-center justify-between">
        <Text className="text-[17px] font-bold text-primary-600">Buscar un viaje</Text>
        <StatusBadge label={statusLabel} variant="success" />
      </View>

      {/* Route */}
      <View className="flex-row gap-3">
        <RouteIndicator />
        <View className="flex-1 gap-4">
          <Pressable onPress={onOriginPress}>
            <View className="gap-0.5">
              <Text className="text-[11px] font-bold uppercase text-gray-500">{originLabel}</Text>
              <Text className="text-[19px] font-bold text-primary-600">{origin}</Text>
            </View>
          </Pressable>

          <View className="h-px bg-gray-200" />

          <Pressable onPress={onDestinationPress}>
            <View className="gap-0.5 pt-1.5">
              <Text className="text-[11px] font-bold uppercase text-gray-500">
                {destinationLabel}
              </Text>
              <Text className="text-[19px] font-bold text-primary-600">{destination}</Text>
            </View>
          </Pressable>
        </View>
      </View>

      {/* Chips */}
      <View className="flex-row gap-2.5">
        <Pressable
          onPress={onDatePress}
          className="h-10 flex-1 flex-row items-center justify-center gap-1.5 rounded-lg border border-success bg-mint-50"
        >
          <Icon name="calendar" size={16} className="text-primary-600" strokeWidth={2.5} />
          <Text className="text-[13px] font-bold text-primary-600">{dateLabel}</Text>
        </Pressable>
        <Pressable
          onPress={onSeatsPress}
          className="h-10 flex-1 flex-row items-center justify-center rounded-lg border border-gray-200 bg-primary-50"
        >
          <Text className="text-[13px] font-bold text-gray-600">{seatsLabel}</Text>
        </Pressable>
      </View>

      {/* CTA */}
      <PrimaryButton size="lg" onPress={onSearchPress}>
        Buscar viajes
      </PrimaryButton>
    </View>
  );
}
