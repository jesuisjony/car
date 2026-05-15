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
      className={`flex-col rounded-[20px] bg-white p-4 ${
        highlighted ? 'border-2 border-primary-600' : 'border border-gray-300'
      }`}
      style={{
        gap: 8,
        shadowColor: '#14213D',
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
              className="text-[17px] font-black text-mint-700"
              style={{ fontFamily: 'PlusJakartaSans-Black' }}
            >
              {departureTime}
            </Text>
            <Text
              className="text-[13px] font-extrabold text-gray-500"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              {duration}
            </Text>
            <Text
              className="text-[17px] font-black text-mint-700"
              style={{ fontFamily: 'PlusJakartaSans-Black' }}
            >
              {arrivalTime}
            </Text>
          </View>

          {/* Route indicator */}
          <View className="items-center pt-1" style={{ width: 16 }}>
            <View className="h-2.75 w-2.75 rounded-full border-[3px] border-mint-700 bg-white" />
            <View className="h-11 w-0.5 bg-mint-700" />
            <View className="h-2.75 w-2.75 rounded-full border-[3px] border-mint-700 bg-white" />
          </View>

          {/* Origin/destination */}
          <View className="justify-between pt-px" style={{ height: 74 }}>
            <Text
              className="text-base font-black text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-Black' }}
            >
              {origin}
            </Text>
            <Text
              className="text-base font-black text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-Black' }}
            >
              {destination}
            </Text>
          </View>
        </View>

        {/* Price */}
        <Text
          className="text-[21px] font-black text-peach-500"
          style={{ fontFamily: 'PlusJakartaSans-Black' }}
        >
          {price}
        </Text>
      </View>

      {/* Driver row */}
      <View className="flex-row items-center justify-between">
        <Text
          className="text-base font-black text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black' }}
        >
          {driverName}
        </Text>
        <View className="flex-row" style={{ gap: 6 }}>
          <View className="rounded-full bg-mint-50 px-2 py-0.5">
            <Text
              className="text-xs font-black text-mint-700"
              style={{ fontFamily: 'PlusJakartaSans-Black' }}
            >
              ★ {rating.toFixed(1)}
            </Text>
          </View>
          <View className="rounded-full bg-cream-100 px-2 py-0.5">
            <Text
              className="text-xs font-extrabold text-primary-600"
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
              mint: 'bg-mint-50',
              peach: 'bg-peach-50',
              cream: 'bg-cream-100',
              primary: 'bg-primary-50',
            };
            const borderMap = {
              mint: 'border-mint-500',
              peach: 'border-peach-500',
              cream: 'border-cream-200',
              primary: 'border-primary-300',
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
                      ? 'bg-mint-100 border border-mint-500'
                      : tag.variant === 'peach'
                        ? 'bg-peach-100 border border-peach-500'
                        : tag.variant === 'cream'
                          ? 'bg-cream-100 border border-cream-200'
                          : 'bg-primary-50 border border-primary-300'
                  }`}
                />
                <Text
                  className="text-[11px] font-black text-primary-600"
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
