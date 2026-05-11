import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function ProfilePublicDriverScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      className="flex-1 bg-cream-50"
      contentContainerStyle={{
        paddingTop: insets.top + 24,
        paddingBottom: Math.max(insets.bottom, 16) + 32,
        paddingHorizontal: 24,
        gap: 24,
      }}
    >
      <Text
        className="text-[22px] text-primary-600"
        style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        onPress={() => router.back()}
      >
        ‹
      </Text>

      <View className="items-center" style={{ gap: 12 }}>
        <View className="flex size-20 items-center justify-center rounded-full border-2 border-primary-600 bg-primary-100">
          <Text
            className="text-2xl font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            CG
          </Text>
        </View>
        <View className="items-center" style={{ gap: 4 }}>
          <Text
            className="text-2xl font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            Cecilia Greirson
          </Text>
          <Text className="text-sm text-warm-600" style={{ fontFamily: 'PlusJakartaSans-Regular' }}>
            Conductor · 4,9 · 27 viajes
          </Text>
        </View>
      </View>

      <View className="rounded-2xl border border-warm-200 bg-white p-4">
        <Text
          className="text-base text-warm-700"
          style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 24 }}
        >
          Viajo seguido hacia Retiro y Aeroparque. Coordino el punto de encuentro por mensaje antes
          de salir.
        </Text>
      </View>

      <View className="rounded-2xl border border-warm-200 bg-white p-4" style={{ gap: 12 }}>
        <Text
          className="text-sm font-black tracking-widest text-gray-500"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          VEHÍCULO
        </Text>
        <View className="flex-row items-center justify-between">
          <Text
            className="text-base font-bold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            Toyota Corolla 2019
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}
