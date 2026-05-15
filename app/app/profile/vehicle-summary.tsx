import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function ProfileVehicleSummaryScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 bg-cream-50 px-6"
      style={{ paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <Text
          className="text-[22px] text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          onPress={() => router.back()}
        >
          ‹
        </Text>

        <View style={{ gap: 8 }}>
          <Text
            className="text-3xl font-black text-primary-600"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 36,
            }}
          >
            Resumen del vehículo
          </Text>
        </View>

        <View className="rounded-2xl border border-warm-200 bg-white p-4" style={{ gap: 12 }}>
          <View className="flex-row items-center justify-between">
            <Text
              className="text-sm font-bold text-warm-600"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              Marca
            </Text>
            <Text
              className="text-base font-extrabold text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              Toyota
            </Text>
          </View>
          <View className="flex-row items-center justify-between">
            <Text
              className="text-sm font-bold text-warm-600"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              Modelo
            </Text>
            <Text
              className="text-base font-extrabold text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              Corolla
            </Text>
          </View>
          <View className="flex-row items-center justify-between">
            <Text
              className="text-sm font-bold text-warm-600"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              Año
            </Text>
            <Text
              className="text-base font-extrabold text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              2019
            </Text>
          </View>
        </View>
      </View>

      <View className="flex-1" />

      <Pressable
        onPress={() => router.back()}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          Guardar
        </Text>
      </Pressable>
    </View>
  );
}
