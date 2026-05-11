import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TripsActiveTripScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      className="flex-1 bg-cream-50"
      contentContainerStyle={{
        paddingTop: insets.top + 24,
        paddingBottom: Math.max(insets.bottom, 16) + 32,
        paddingHorizontal: 24,
        gap: 16,
      }}
    >
      <Text
        className="text-[22px] text-primary-600"
        style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        onPress={() => router.back()}
      >
        ‹
      </Text>

      <View className="rounded-2xl border border-warm-200 bg-white p-4" style={{ gap: 12 }}>
        <View className="flex-row items-center justify-between">
          <Text
            className="text-sm font-bold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            Estado
          </Text>
          <View className="rounded-full bg-lavender-100 px-3 py-1">
            <Text
              className="text-xs font-extrabold text-lavender-700"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              En curso
            </Text>
          </View>
        </View>
        <View className="flex-row items-center justify-between">
          <Text
            className="text-sm font-bold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            Origen
          </Text>
          <Text
            className="text-base font-extrabold text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            Retiro, Buenos Aires
          </Text>
        </View>
        <View className="flex-row items-center justify-between">
          <Text
            className="text-sm font-bold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            Destino
          </Text>
          <Text
            className="text-base font-extrabold text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            Mar del Plata
          </Text>
        </View>
        <View className="flex-row items-center justify-between">
          <Text
            className="text-sm font-bold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            Conductor
          </Text>
          <Text
            className="text-base font-extrabold text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            Cecilia Greirson
          </Text>
        </View>
      </View>

      <Pressable
        onPress={() => router.push('/trips/cancel')}
        className="h-[54px] items-center justify-center rounded-2xl border-2 border-peach-500 bg-white"
      >
        <Text
          className="text-base font-extrabold text-peach-500"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          Cancelar viaje
        </Text>
      </Pressable>
    </ScrollView>
  );
}
