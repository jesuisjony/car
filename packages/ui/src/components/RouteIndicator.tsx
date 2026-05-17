import { View } from 'react-native';

type RouteIndicatorProps = {
  originColor?: string;
  destinationColor?: string;
  lineColor?: string;
};

export function RouteIndicator({
  originColor = 'bg-primary-700',
  destinationColor = 'bg-accent-200',
  lineColor = 'bg-gray-200',
}: RouteIndicatorProps): JSX.Element {
  return (
    <View className="items-center pt-1.5">
      <View className={`size-2.5 rounded-pill ${originColor}`} />
      <View className={`my-1.5 min-h-9 w-0.5 flex-1 ${lineColor}`} />
      <View className={`size-2.5 rounded-pill ${destinationColor}`} />
    </View>
  );
}
