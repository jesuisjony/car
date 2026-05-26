import { Pressable, Text, View } from 'react-native';

export interface TripResultCardProps {
  departureTime: string;
  arrivalTime: string;
  duration: string;
  origin: string;
  destination: string;
  price: string;
  driverName: string;
  rating: number;
  seats: number;
  tags?: Array<{ label: string; variant: 'mint' | 'peach' | 'cream' | 'primary' }>;
  highlighted?: boolean;
  onPress?: () => void;
}

export function TripResultCard({
  departureTime,
  arrivalTime,
  duration,
  origin,
  destination,
  price,
  driverName,
  rating,
  seats,
  tags,
  highlighted = false,
  onPress,
}: TripResultCardProps): JSX.Element {
  return (
    <Pressable
      onPress={onPress}
      className={`flex-col rounded-[20px] bg-white p-4 dark:bg-dark-surface ${
        highlighted
          ? 'border-2 border-primary-700 dark:border-dark-action'
          : 'border border-gray-200 dark:border-dark-border'
      }`}
      style={{
        gap: 8,
        shadowColor: '#111111',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.06,
        shadowRadius: 18,
        elevation: 4,
      }}
    >
      {/* Route row */}
      <View className="flex-row justify-between">
        <View className="flex-row" style={{ gap: 10 }}>
          {/* Time column */}
          <View className="items-end" style={{ gap: 2, width: 58 }}>
            <Text
              className="text-[17px] font-bold text-gray-800 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-Black' }}
            >
              {departureTime}
            </Text>
            <Text
              className="text-[13px] font-extrabold text-gray-500 dark:text-dark-tertiary"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              {duration}
            </Text>
            <Text
              className="text-[17px] font-bold text-gray-800 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-Black' }}
            >
              {arrivalTime}
            </Text>
          </View>

          {/* Route indicator */}
          <View className="items-center pt-1" style={{ width: 16 }}>
            <View className="h-[11px] w-[11px] rounded-full border-[3px] border-primary-700 bg-white dark:border-dark-action dark:bg-dark-surface" />
            <View className="h-11 w-0.5 bg-primary-700 dark:bg-dark-action" />
            <View className="h-[11px] w-[11px] rounded-full border-[3px] border-primary-700 bg-white dark:border-dark-action dark:bg-dark-surface" />
          </View>

          {/* Origin/destination */}
          <View className="justify-between pt-px" style={{ height: 74 }}>
            <Text
              className="text-base font-bold text-gray-800 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-Black' }}
            >
              {origin}
            </Text>
            <Text
              className="text-base font-bold text-gray-800 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-Black' }}
            >
              {destination}
            </Text>
          </View>
        </View>

        {/* Price */}
        <Text
          className="text-[21px] font-bold text-gray-900 dark:text-dark-primary"
          style={{ fontFamily: 'PlusJakartaSans-Black' }}
        >
          {price}
        </Text>
      </View>

      {/* Driver row */}
      <View className="flex-row items-center justify-between">
        <Text
          className="text-base font-bold text-gray-800 dark:text-dark-primary"
          style={{ fontFamily: 'PlusJakartaSans-Black' }}
        >
          {driverName}
        </Text>
        <View className="flex-row" style={{ gap: 6 }}>
          <View className="rounded-full bg-accent-50 px-2 py-0.5 dark:bg-accent-200">
            <Text
              className="text-xs font-semibold text-gray-800 dark:text-dark-inverse"
              style={{ fontFamily: 'PlusJakartaSans-Black' }}
            >
              ★ {rating.toFixed(1)}
            </Text>
          </View>
          <View className="rounded-full bg-gray-100 px-2 py-0.5 dark:bg-dark-muted">
            <Text
              className="text-xs font-semibold text-gray-700 dark:text-dark-secondary"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              {seats} asiento{seats > 1 ? 's' : ''}
            </Text>
          </View>
        </View>
      </View>

      {/* Tags */}
      {tags && tags.length > 0 && (
        <View className="flex-row flex-wrap" style={{ gap: 7 }}>
          {tags.map((tag, i) => {
            const bgMap = {
              mint: 'bg-accent-50 dark:bg-accent-200',
              peach: 'bg-gray-50 dark:bg-dark-muted',
              cream: 'bg-gray-100 dark:bg-dark-muted',
              primary: 'bg-gray-50 dark:bg-dark-muted',
            };
            const borderMap = {
              mint: 'border-accent-200 dark:border-accent-700',
              peach: 'border-gray-200 dark:border-dark-border',
              cream: 'border-gray-200 dark:border-dark-border',
              primary: 'border-gray-300 dark:border-dark-border',
            };
            return (
              <View
                key={i}
                className={`flex-row items-center rounded-full border ${bgMap[tag.variant]} ${borderMap[tag.variant]} px-2 py-0.5`}
                style={{ gap: 4 }}
              >
                <View
                  className={`h-2.5 w-3 rounded-sm ${
                    tag.variant === 'mint'
                      ? 'bg-accent-100 border border-accent-200 dark:bg-accent-200 dark:border-accent-300'
                      : tag.variant === 'peach'
                        ? 'bg-gray-100 border border-gray-200 dark:bg-dark-elevated dark:border-dark-border'
                        : tag.variant === 'cream'
                          ? 'bg-gray-100 border border-gray-200 dark:bg-dark-elevated dark:border-dark-border'
                          : 'bg-gray-50 border border-gray-300 dark:bg-dark-elevated dark:border-dark-border'
                  }`}
                />
                <Text
                  className="text-[11px] font-semibold text-gray-800 dark:text-dark-primary"
                  style={{ fontFamily: 'PlusJakartaSans-Black' }}
                >
                  {tag.label}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </Pressable>
  );
}
