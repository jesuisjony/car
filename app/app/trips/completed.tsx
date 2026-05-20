import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '@car/ui';

import { useActiveTrip } from '../../src/lib/trips';

function BackArrow({ onPress }: { onPress: () => void }): JSX.Element {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="h-10 w-10 justify-center">
      <Text
        className="text-[28px] text-primary-600"
        style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
      >
        ‹
      </Text>
    </Pressable>
  );
}

export default function TripCompletedScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { tripId } = useLocalSearchParams<{ tripId?: string }>();
  const { data: activeData } = useActiveTrip();

  const resolvedTripId = tripId ?? activeData?.trip.id ?? '';

  return (
    <View
      className="flex-1 bg-cream-50 px-6"
      style={{ paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <BackArrow onPress={() => router.back()} />

      <View className="flex-1 items-center justify-center" style={{ gap: 24 }}>
        <View className="flex size-24 items-center justify-center rounded-full bg-accent-100">
          <Text
            className="text-[40px] font-black text-success"
            style={{ fontFamily: 'PlusJakartaSans-Black' }}
          >
            ✓
          </Text>
        </View>

        <View className="items-center" style={{ gap: 8 }}>
          <Text
            className="text-center text-3xl font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            Viaje completado
          </Text>
          <Text
            className="text-center text-body text-gray-600"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
          >
            ¡Gracias por viajar con Car! Esperamos verte pronto.
          </Text>
        </View>
      </View>

      <PrimaryButton
        label="Calificar"
        disabled={!resolvedTripId}
        onPress={() => resolvedTripId && router.push(`/request/rating?tripId=${resolvedTripId}`)}
      />
    </View>
  );
}
