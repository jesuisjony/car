import { Pressable, Text, View } from 'react-native';

type OriginCityFieldProps = {
  origin: string;
  originLabel?: string;
  onPress?: () => void;
};

export function OriginCityField({
  origin,
  originLabel = 'CIUDAD DE SALIDA',
  onPress,
}: OriginCityFieldProps): JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="rounded-[20px] border border-gray-200 bg-surface p-card shadow-card"
    >
      <View className="gap-0.5">
        <Text className="text-[11px] font-bold uppercase text-gray-500">{originLabel}</Text>
        <Text className="text-[19px] font-bold text-gray-800">{origin}</Text>
      </View>
    </Pressable>
  );
}
