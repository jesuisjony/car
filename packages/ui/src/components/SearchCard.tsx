import { Pressable, Text, View } from 'react-native';

import { PrimaryButton } from './PrimaryButton';
import { RouteIndicator } from './RouteIndicator';
import { Icon } from './ui/Icon';

type SearchCardProps = {
  origin: string;
  destination: string;
  originLabel?: string;
  destinationLabel?: string;
  dateLabel?: string;
  seatsLabel?: string;
  actionLabel?: string;
  actionDisabled?: boolean;
  cornerPillLabel?: string;
  cornerPillAccessibilityLabel?: string;
  statusLabel?: string;
  onSearchPress?: () => void;
  onCornerPillPress?: () => void;
  onDatePress?: () => void;
  onSeatsPress?: () => void;
  onOriginPress?: () => void;
  onDestinationPress?: () => void;
};

export function SearchCard({
  origin,
  destination,
  originLabel = 'CIUDAD DE ORIGEN',
  destinationLabel = 'CIUDAD DE DESTINO',
  dateLabel = 'Hoy',
  seatsLabel = '1 asiento',
  actionLabel = 'Buscar viajes',
  actionDisabled = false,
  cornerPillLabel,
  cornerPillAccessibilityLabel,
  onSearchPress,
  onCornerPillPress,
  onDatePress,
  onSeatsPress,
  onOriginPress,
  onDestinationPress,
}: SearchCardProps): JSX.Element {
  return (
    <View className="gap-stack-sm rounded-[20px] border border-gray-200 bg-surface p-card shadow-card">
      {cornerPillLabel ? (
        <View className="flex-row justify-end">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={cornerPillAccessibilityLabel ?? cornerPillLabel}
            onPress={onCornerPillPress}
            className="h-8 flex-row items-center gap-1.5 rounded-full border border-gray-200 bg-accent-50 px-3"
          >
            <Icon name="bus" size={14} className="text-gray-800" strokeWidth={2.5} />
            <Text className="text-[12px] font-extrabold text-gray-800">{cornerPillLabel}</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Route */}
      <View className="flex-row gap-3">
        <RouteIndicator />
        <View className="flex-1 gap-4">
          <Pressable onPress={onOriginPress}>
            <View className="gap-0.5">
              <Text className="text-[11px] font-bold uppercase text-gray-500">{originLabel}</Text>
              <Text className="text-[19px] font-bold text-gray-800">{origin}</Text>
            </View>
          </Pressable>

          <View className="h-px bg-gray-200" />

          <Pressable onPress={onDestinationPress}>
            <View className="gap-0.5 pt-1.5">
              <Text className="text-[11px] font-bold uppercase text-gray-500">
                {destinationLabel}
              </Text>
              <Text
                className={`text-[19px] font-bold ${destination ? 'text-gray-800' : 'text-gray-400'}`}
              >
                {destination || '¿A dónde vas?'}
              </Text>
            </View>
          </Pressable>
        </View>
      </View>

      {/* Chips */}
      <View className="flex-row gap-2.5">
        <Pressable
          onPress={onDatePress}
          className="h-10 flex-1 flex-row items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-accent-50"
        >
          <Icon name="calendar" size={16} className="text-gray-800" strokeWidth={2.5} />
          <Text className="text-[13px] font-bold text-gray-800">{dateLabel}</Text>
        </Pressable>
        <Pressable
          onPress={onSeatsPress}
          className="h-10 flex-1 flex-row items-center justify-center rounded-lg border border-gray-200 bg-primary-50"
        >
          <Text className="text-[13px] font-bold text-gray-600">{seatsLabel}</Text>
        </Pressable>
      </View>

      {/* CTA */}
      <View className="mt-2">
        <PrimaryButton size="lg" onPress={onSearchPress} disabled={actionDisabled}>
          {actionLabel}
        </PrimaryButton>
      </View>
    </View>
  );
}
