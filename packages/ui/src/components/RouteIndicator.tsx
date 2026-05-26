import { View } from 'react-native';

type RouteIndicatorProps = {
  originColor?: string;
  destinationColor?: string;
  lineColor?: string;
};

export function RouteIndicator({
  originColor = 'bg-primary-700 dark:bg-dark-action',
  destinationColor = 'bg-accent-200',
  lineColor = 'bg-gray-200 dark:bg-dark-border',
}: RouteIndicatorProps): JSX.Element {
  return (
    <View className="items-center pt-1.5">
      <View className={`size-2.5 rounded-pill ${originColor}`} />
      <View className={`my-1.5 w-0.5 flex-1 ${lineColor}`} />
      <View className={`size-2.5 rounded-pill ${destinationColor}`} />
    </View>
  );
}
