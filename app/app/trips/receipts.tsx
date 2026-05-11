import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TripsReceiptsScreen(): JSX.Element {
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

      <View className="items-center" style={{ gap: 8 }}>
        <Text
          className="text-2xl font-black text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          Recibo
        </Text>
        <Text className="text-sm text-warm-500" style={{ fontFamily: 'PlusJakartaSans-Regular' }}>
          15 Dic 2025 · ARS 12.400
        </Text>
      </View>

      <View className="rounded-2xl border border-warm-200 bg-white p-4" style={{ gap: 12 }}>
        <View className="flex-row items-center justify-between">
          <Text
            className="text-sm font-bold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            Viaje
          </Text>
          <Text
            className="text-base font-extrabold text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            Retiro → Mar del Plata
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
        <View className="flex-row items-center justify-between">
          <Text
            className="text-sm font-bold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            Método de pago
          </Text>
          <Text
            className="text-base font-extrabold text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            Tarjeta **** 4242
          </Text>
        </View>
        <View className="border-t border-warm-200 pt-3 flex-row items-center justify-between">
          <Text
            className="text-sm font-bold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            Total
          </Text>
          <Text
            className="text-lg font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            ARS 12.400
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}
