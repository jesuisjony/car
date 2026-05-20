import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton, SecondaryButton } from '@car/ui';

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

export default function TripInProgressScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data, isLoading } = useActiveTrip();
  const trip = data?.trip;

  return (
    <View
      className="flex-1 bg-cream-50 px-6"
      style={{ paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <BackArrow onPress={() => router.back()} />

      <View className="flex-1 items-center justify-center" style={{ gap: 24 }}>
        <View className="flex size-24 items-center justify-center rounded-full bg-primary-100">
          <Text
            className="text-[40px] font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black' }}
          >
            →
          </Text>
        </View>

        <View className="items-center" style={{ gap: 8 }}>
          <Text
            className="text-center text-3xl font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            Viaje en curso
          </Text>
          <Text
            className="text-center text-body text-gray-600"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
          >
            {isLoading
              ? 'Cargando...'
              : `${trip?.origin ?? '—'} → ${trip?.destination ?? '—'} · Llegada estimada: ${trip?.arrivalTime ?? '—'}`}
          </Text>
        </View>
      </View>

      <View style={{ gap: 12 }}>
        <PrimaryButton
          label="Ver detalle"
          disabled={!trip?.id}
          onPress={() => trip?.id && router.push(`/trips/${trip.id}`)}
        />
        <SecondaryButton
          label="Contactar conductor"
          disabled={!trip?.driverId}
          onPress={() => trip?.driverId && router.push(`/messages/${trip.driverId}`)}
        />
      </View>
    </View>
  );
}
